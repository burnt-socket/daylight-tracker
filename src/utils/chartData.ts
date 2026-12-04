import { dayLengthMinutes, SUN_ALTITUDE } from './solar'
import { minutesToHours } from './daylight'
import type { DaylightDay } from '@/types'

/** Cumulative minutes the sun is above each twilight limit. */
export interface TwilightTotals {
  civilMin: number
  nauticalMin: number
  astronomicalMin: number
}

/** One chart row. Band fields are stacked increments (hours) above the previous band. */
export interface ChartPoint {
  date: string
  hours: number
  daylightMin: number
  twilight?: TwilightTotals
  civilBand?: number
  nauticalBand?: number
  astronomicalBand?: number
}

/** Cumulative twilight totals for a date and latitude, from the local solar calculation. */
export function twilightTotals(isoDate: string, lat: number): TwilightTotals {
  return {
    civilMin: dayLengthMinutes(isoDate, lat, SUN_ALTITUDE.civil),
    nauticalMin: dayLengthMinutes(isoDate, lat, SUN_ALTITUDE.nautical),
    astronomicalMin: dayLengthMinutes(isoDate, lat, SUN_ALTITUDE.astronomical),
  }
}

/**
 * Builds chart rows from API days. With a latitude, adds twilight bands stacked on the API
 * daylight value; band heights come from the calc so small API/calc differences don't leak in.
 */
export function buildChartPoints(days: DaylightDay[], twilightLat: number | null): ChartPoint[] {
  return days.map((d) => {
    const point: ChartPoint = {
      date: d.date,
      hours: minutesToHours(d.durationMinutes),
      daylightMin: d.durationMinutes,
    }
    if (twilightLat === null) return point
    const totals = twilightTotals(d.date, twilightLat)
    // Shift calc totals onto the API daylight, keeping tops monotonic and within 24 h
    const offset = d.durationMinutes - dayLengthMinutes(d.date, twilightLat, SUN_ALTITUDE.sunrise)
    const civilTop = clampTop(totals.civilMin + offset, d.durationMinutes)
    const nauticalTop = clampTop(totals.nauticalMin + offset, civilTop)
    const astroTop = clampTop(totals.astronomicalMin + offset, nauticalTop)
    return {
      ...point,
      twilight: totals,
      civilBand: minutesToHours(civilTop - d.durationMinutes),
      nauticalBand: minutesToHours(nauticalTop - civilTop),
      astronomicalBand: minutesToHours(astroTop - nauticalTop),
    }
  })
}

function clampTop(minutes: number, floor: number): number {
  return Math.min(1440, Math.max(floor, minutes))
}
