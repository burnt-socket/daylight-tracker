import { differenceInMinutes, parseISO } from 'date-fns'
import { formatDayMonthEu } from './format'

export interface AstronomicalEvent {
  date: string
  label: string
  type: 'solstice' | 'equinox'
}

export function getSolsticesAndEquinoxes(year: number): AstronomicalEvent[] {
  const events: Array<Omit<AstronomicalEvent, 'label'>> = [
    { date: `${year}-03-20`, type: 'equinox' },
    { date: `${year}-06-21`, type: 'solstice' },
    { date: `${year}-09-22`, type: 'equinox' },
    { date: `${year}-12-21`, type: 'solstice' },
  ]
  return events.map((e) => ({
    ...e,
    label: `${e.type === 'equinox' ? 'Eq' : 'Sol'} ${formatDayMonthEu(e.date)}`,
  }))
}

/** Returns the first-of-month dates (`yyyy-MM-01`) from a list of ISO dates, for chart ticks. */
export function getMonthStartTicks(dates: string[]): string[] {
  return dates.filter((d) => d.endsWith('-01'))
}

/**
 * Minutes between two Open-Meteo local wall-clock times (`yyyy-MM-ddTHH:mm`, no offset).
 * Both are parsed as UTC so the browser's own timezone/DST cannot skew the result.
 */
export function calcDurationMinutes(sunrise: string, sunset: string): number {
  return differenceInMinutes(parseAsUtc(sunset), parseAsUtc(sunrise))
}

function parseAsUtc(iso: string): Date {
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(iso)
  return parseISO(hasOffset ? iso : `${iso}Z`)
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}h ${m}m`
}

/** Signed difference between two durations: `+2h 13m`, `−25m`, `±0m`. */
export function formatDurationDiff(minutes: number): string {
  if (minutes === 0) return '±0m'
  const abs = Math.abs(minutes)
  const sign = minutes > 0 ? '+' : '−'
  return `${sign}${abs < 60 ? `${abs}m` : formatDuration(abs)}`
}

export function formatDelta(deltaMinutes: number): string {
  if (deltaMinutes === 0) return 'Same as yesterday'
  const sign = deltaMinutes > 0 ? '+' : ''
  return `${sign}${deltaMinutes} min vs yesterday`
}

export function minutesToHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100
}
