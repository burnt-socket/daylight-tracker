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
