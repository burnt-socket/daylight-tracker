import { addDays, addYears, differenceInCalendarDays, format, isValid, parseISO } from 'date-fns'
import { getSolsticesAndEquinoxes } from './daylight'

/**
 * The solstice closest to `isoDate` (from the previous, same or next year).
 * On an exact tie the later solstice wins.
 */
export function nearestSolstice(isoDate: string): string {
  const date = parseISO(isoDate)
  const year = date.getFullYear()
  const solstices = [year - 1, year, year + 1]
    .flatMap(getSolsticesAndEquinoxes)
    .filter((e) => e.type === 'solstice')
    .map((e) => e.date)
  let best = solstices[0]!
  for (const s of solstices) {
    const distance = Math.abs(differenceInCalendarDays(parseISO(s), date))
    const bestDistance = Math.abs(differenceInCalendarDays(parseISO(best), date))
    if (distance <= bestDistance) best = s // ascending order → ties go to the later one
  }
  return best
}

/**
 * The date with the same day length as `isoDate`: its reflection across the nearest
 * solstice. Shifted ±1 year to land within `[rangeStart, rangeEnd]`; `null` if it can't.
 */
export function getMirrorDate(
  isoDate: string,
  rangeStart: string,
  rangeEnd: string
): string | null {
  const date = parseISO(isoDate)
  if (!isValid(date)) return null
  const solstice = parseISO(nearestSolstice(isoDate))
  const mirror = addDays(solstice, differenceInCalendarDays(solstice, date))
  for (const shift of [0, 1, -1]) {
    const candidate = format(addYears(mirror, shift), 'yyyy-MM-dd')
    if (candidate >= rangeStart && candidate <= rangeEnd) return candidate
  }
  return null
}
