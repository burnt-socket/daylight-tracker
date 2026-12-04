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
  const start = Date.parse(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(start)) return null
  for (let i = 1; i <= MAX_SCAN_DAYS; i++) {
    const date = new Date(start + i * 86_400_000).toISOString().slice(0, 10)
    const length = dayLengthMinutes(date, lat, SUN_ALTITUDE.sunrise)
    if (getPolarState(length) !== state) return date
  }
  return null
}
