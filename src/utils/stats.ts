import { differenceInCalendarDays, isValid, parseISO } from 'date-fns'
import { getSolsticesAndEquinoxes } from './daylight'
import type { AstronomicalEvent } from './daylight'
import { dayLengthMinutes, SUN_ALTITUDE } from './solar'
import { getPolarState, polarPeriodBounds } from './polar'
import type { PolarState } from './polar'

/** A solstice/equinox occurrence with the days left until it (0 = today). */
export interface UpcomingEvent extends AstronomicalEvent {
  daysUntil: number
}

/** Longest or shortest day of the year: a solstice, or a whole polar period around it. */
export interface ExtremeDay {
  event: UpcomingEvent
  minutes: number
  /** `startsIn` < 0 means the period is already under way. */
  polar?: { state: PolarState; from: string; to: string; days: number; startsIn: number }
}

export interface YearStats {
  longest: ExtremeDay
  shortest: ExtremeDay
  nextEquinox: UpcomingEvent
  /** Difference between the longest and shortest day. */
  swingMinutes: number
}

/** Next occurrence (today or later) of each solstice/equinox, sorted by date. */
export function upcomingEvents(todayIso: string): UpcomingEvent[] {
  const today = parseISO(todayIso)
  if (!isValid(today)) return []
  const year = today.getFullYear()
  const seen = new Set<string>()
  return [year, year + 1]
    .flatMap(getSolsticesAndEquinoxes)
    .map((e) => ({ ...e, daysUntil: differenceInCalendarDays(parseISO(e.date), today) }))
    .filter((e) => {
      const key = e.date.slice(5) // one per calendar slot (Mar Eq, Jun Sol, …)
      if (e.daysUntil < 0 || seen.has(key)) return false
      seen.add(key)
      return true
    })
}

function extremeAt(event: UpcomingEvent, lat: number, todayIso: string): ExtremeDay {
  const minutes = dayLengthMinutes(event.date, lat, SUN_ALTITUDE.sunrise)
  const state = getPolarState(minutes)
  const bounds = state ? polarPeriodBounds(event.date, lat, state) : null
  if (!state || !bounds) return { event, minutes }
  const startsIn = differenceInCalendarDays(parseISO(bounds.from), parseISO(todayIso))
  return { event, minutes, polar: { state, ...bounds, startsIn } }
}

/**
 * Year-at-a-glance figures for a latitude, from the local solar calculation: the upcoming
 * longest and shortest day (a solstice, or the polar period around it), the next equinox,
 * and the yearly swing. At the equator both solstices tie; June is then called longest.
 */
export function yearStats(todayIso: string, lat: number): YearStats | null {
  const events = upcomingEvents(todayIso)
  const solstices = events
    .filter((e) => e.type === 'solstice')
    .map((e) => extremeAt(e, lat, todayIso))
  const nextEquinox = events.find((e) => e.type === 'equinox')
  const [a, b] = solstices
  if (!a || !b || !nextEquinox) return null
  const juneFirst = a.event.date.slice(5, 7) === '06' ? [a, b] : [b, a]
  const [june, december] = juneFirst as [ExtremeDay, ExtremeDay]
  const [longest, shortest] = june.minutes >= december.minutes ? [june, december] : [december, june]
  return { longest, shortest, nextEquinox, swingMinutes: longest.minutes - shortest.minutes }
}
