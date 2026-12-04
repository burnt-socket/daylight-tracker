import { dayLengthMinutes, SUN_ALTITUDE } from './solar'

/** Days with no sunrise/sunset. Open-Meteo reports both as `00:00` on these days. */
export type PolarState = 'polar-night' | 'midnight-sun'

const MINUTES_PER_DAY = 1440
const MAX_SCAN_DAYS = 366

/** Polar state from a day's daylight duration, or `null` for an ordinary day. */
export function getPolarState(durationMinutes: number): PolarState | null {
  if (durationMinutes <= 0) return 'polar-night'
  if (durationMinutes >= MINUTES_PER_DAY) return 'midnight-sun'
  return null
}

export const POLAR_LABEL: Record<PolarState, string> = {
  'polar-night': 'Polar night',
  'midnight-sun': 'Midnight sun',
}

/**
 * First date after `isoDate` on which the polar state no longer holds — the first sunrise
 * after polar night, or the first sunset after midnight sun. Uses the local solar
 * calculation; `null` if it doesn't end within a year (safety guard — never on Earth).
 */
export function polarPeriodEnd(isoDate: string, lat: number, state: PolarState): string | null {
  return scanUntilStateChanges(isoDate, lat, state, 1)
}

/**
 * First and last day of the polar period around `isoDate` (which must itself be in `state`).
 * `null` if either edge isn't found within a year.
 */
export function polarPeriodBounds(
  isoDate: string,
  lat: number,
  state: PolarState
): { from: string; to: string; days: number } | null {
  const before = scanUntilStateChanges(isoDate, lat, state, -1)
  const after = scanUntilStateChanges(isoDate, lat, state, 1)
  if (!before || !after) return null
  const from = shiftDays(before, 1)
  const to = shiftDays(after, -1)
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1
  return { from, to, days }
}

/** Walks day by day (`step` ±1) from `isoDate`; returns the first date not in `state`. */
function scanUntilStateChanges(
  isoDate: string,
  lat: number,
  state: PolarState,
  step: 1 | -1
): string | null {
  if (Number.isNaN(Date.parse(`${isoDate}T00:00:00Z`))) return null
  for (let i = 1; i <= MAX_SCAN_DAYS; i++) {
    const date = shiftDays(isoDate, i * step)
    const length = dayLengthMinutes(date, lat, SUN_ALTITUDE.sunrise)
    if (getPolarState(length) !== state) return date
  }
  return null
}

function shiftDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
}
