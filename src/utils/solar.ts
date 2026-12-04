/**
 * Low-precision solar position (Astronomical Almanac / NOAA style, ~1–2 min accuracy away
 * from the poles). Used for twilight, which Open-Meteo's daily API does not provide.
 */

const RAD = Math.PI / 180
const MINUTES_PER_DAY = 1440

/** Sun altitudes (degrees) that define each event; sunrise includes refraction + disc radius. */
export const SUN_ALTITUDE = {
  sunrise: -0.833,
  civil: -6,
  nautical: -12,
  astronomical: -18,
} as const

export type SunAltitudeKey = keyof typeof SUN_ALTITUDE

interface SolarPosition {
  /** Declination in degrees. */
  declination: number
  /** Equation of time in minutes (apparent − mean solar time). */
  equationOfTime: number
}

/** Milliseconds of 00:00 UTC on an ISO calendar date (`yyyy-MM-dd`). */
function utcMidnightMs(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00Z`)
}

/** Sun position at a UTC instant given in ms since epoch. */
export function solarPosition(utcMs: number): SolarPosition {
  const n = utcMs / 86_400_000 + 2440587.5 - 2451545.0 // days since J2000.0
  const meanLong = mod(280.46 + 0.9856474 * n, 360)
  const anomaly = mod(357.528 + 0.9856003 * n, 360) * RAD
  const eclLong = (meanLong + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD
  const obliquity = (23.439 - 0.0000004 * n) * RAD
  const rightAsc = Math.atan2(Math.cos(obliquity) * Math.sin(eclLong), Math.cos(eclLong)) / RAD
  return {
    declination: Math.asin(Math.sin(obliquity) * Math.sin(eclLong)) / RAD,
    equationOfTime: 4 * wrap180(meanLong - rightAsc),
  }
}

/**
 * Half-arc (minutes) the sun spends above `altitudeDeg`: 0 if it never gets that high,
 * 720 if it never drops below.
 */
function halfArcMinutes(lat: number, declination: number, altitudeDeg: number): number {
  const phi = clampLat(lat) * RAD
  const dec = declination * RAD
  const cosH =
    (Math.sin(altitudeDeg * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec))
  if (cosH >= 1) return 0
  if (cosH <= -1) return MINUTES_PER_DAY / 2
  return (4 * Math.acos(cosH)) / RAD // 1° of hour angle = 4 min
}

/** Solar noon of a local calendar date as UTC ms, plus the sun position at that instant. */
function solarNoon(isoDate: string, lon: number): { utcMs: number; pos: SolarPosition } {
  const meanNoonMs = utcMidnightMs(isoDate) + (720 - 4 * lon) * 60_000
  const eot = solarPosition(meanNoonMs).equationOfTime
  const utcMs = meanNoonMs - eot * 60_000
  return { utcMs, pos: solarPosition(utcMs) }
}

/**
 * Minutes per day the sun is above `altitudeDeg` on a calendar date (0–1440).
 * Longitude barely matters for length, so it is evaluated at Greenwich noon.
 */
export function dayLengthMinutes(isoDate: string, lat: number, altitudeDeg: number): number {
  const { pos } = solarNoon(isoDate, 0)
  return Math.round(2 * halfArcMinutes(lat, pos.declination, altitudeDeg))
}

/**
 * UTC instants when the sun crosses `altitudeDeg` on the local calendar date.
 * `null` when it never crosses that day (polar day / night, white nights).
 */
export function eventTimesUtc(
  isoDate: string,
  lat: number,
  lon: number,
  altitudeDeg: number
): { rise: Date | null; set: Date | null } {
  const noon = solarNoon(isoDate, lon)
  const firstGuess = halfArcMinutes(lat, noon.pos.declination, altitudeDeg)
  if (firstGuess === 0 || firstGuess === MINUTES_PER_DAY / 2) return { rise: null, set: null }
  // One refinement using the declination at each event's estimated time
  const at = (sign: -1 | 1): Date | null => {
    const estMs = noon.utcMs + sign * firstGuess * 60_000
    const half = halfArcMinutes(lat, solarPosition(estMs).declination, altitudeDeg)
    if (half === 0 || half === MINUTES_PER_DAY / 2) return null
    return new Date(noon.utcMs + sign * half * 60_000)
  }
  return { rise: at(-1), set: at(1) }
}

function mod(value: number, m: number): number {
  return ((value % m) + m) % m
}

function wrap180(deg: number): number {
  return mod(deg + 180, 360) - 180
}

/** Avoids division by zero at the exact poles. */
function clampLat(lat: number): number {
  return Math.max(-89.999, Math.min(89.999, lat))
}
