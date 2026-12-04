import { format, isValid, parseISO } from 'date-fns'

/** European numeric date pattern; switch to `dd.MM.yyyy` here for leading zeros. */
export const EU_DATE = 'd.M.yyyy'
const EU_DAY_MONTH = 'd.M.'

function formatIso(iso: string, pattern: string): string {
  const date = parseISO(iso)
  return isValid(date) ? format(date, pattern) : iso
}

/** `2026-12-04` → `4.12.2026`. Returns the input unchanged if it is not a valid ISO date. */
export function formatDateEu(iso: string): string {
  return formatIso(iso, EU_DATE)
}

/** `2026-12-04` → `4.12.` (short form for chart labels). */
export function formatDayMonthEu(iso: string): string {
  return formatIso(iso, EU_DAY_MONTH)
}

/** `2026-12-04` → `Friday 4.12.2026`. */
export function formatWeekdayDateEu(iso: string): string {
  return formatIso(iso, `EEEE ${EU_DATE}`)
}

/** ISO timestamp → `4.12.2026 10:00` in UTC, independent of the browser timezone. */
export function formatDateTimeUtcEu(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const utc = date.toISOString()
  return `${formatDateEu(utc.slice(0, 10))} ${utc.slice(11, 16)}`
}

/** UTC instant → `HH:mm` wall-clock at a fixed UTC offset (the location's, not the browser's). */
export function formatClockAtOffset(utc: Date | null, offsetSeconds: number): string {
  if (!utc || Number.isNaN(utc.getTime())) return '—'
  return new Date(utc.getTime() + offsetSeconds * 1000).toISOString().slice(11, 16)
}

/** Relative day phrase: `today`, `tomorrow`, `in 17 days`; past values read `now` (ongoing). */
export function formatDaysUntil(days: number): string {
  if (days < 0) return 'now'
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return `in ${days} days`
}

/** `18.5.–25.7.2027`, or both years when they differ: `28.11.2026–14.1.2027`. */
export function formatDateRangeEu(from: string, to: string): string {
  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  return `${sameYear ? formatDayMonthEu(from) : formatDateEu(from)}–${formatDateEu(to)}`
}
