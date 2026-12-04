import { describe, it, expect } from 'vitest'
import { dayLengthMinutes, eventTimesUtc, solarPosition, SUN_ALTITUDE } from './solar'

const HELSINKI = { lat: 60.17, lon: 24.94 }
const TROMSO = { lat: 69.65, lon: 18.96 }

const hhmm = (d: Date | null) => d?.toISOString().slice(11, 16)
const minutesBetween = (a: Date, b: Date) => (b.getTime() - a.getTime()) / 60_000

describe('solarPosition', () => {
  it('declination near +23.44° at June solstice', () => {
    expect(solarPosition(Date.UTC(2026, 5, 21, 12)).declination).toBeCloseTo(23.44, 1)
  })

  it('declination near 0° at March equinox', () => {
    expect(Math.abs(solarPosition(Date.UTC(2026, 2, 20, 15)).declination)).toBeLessThan(0.2)
  })

  it('equation of time near +16 min in early November', () => {
    expect(solarPosition(Date.UTC(2026, 10, 3, 12)).equationOfTime).toBeCloseTo(16.4, 0)
  })
})

describe('dayLengthMinutes', () => {
  it('matches Open-Meteo for Helsinki 4.12.2026 (6h 16m)', () => {
    expect(dayLengthMinutes('2026-12-04', HELSINKI.lat, SUN_ALTITUDE.sunrise)).toBe(376)
  })

  it('is about 12h 07m at the equator on the equinox (refraction adds ~7 min)', () => {
    const len = dayLengthMinutes('2026-03-20', 0, SUN_ALTITUDE.sunrise)
    expect(Math.abs(len - 727)).toBeLessThanOrEqual(2)
  })

  it('Helsinki midsummer: no nautical or astronomical night → 1440', () => {
    expect(dayLengthMinutes('2026-06-21', HELSINKI.lat, SUN_ALTITUDE.nautical)).toBe(1440)
    expect(dayLengthMinutes('2026-06-21', HELSINKI.lat, SUN_ALTITUDE.astronomical)).toBe(1440)
    expect(dayLengthMinutes('2026-06-21', HELSINKI.lat, SUN_ALTITUDE.civil)).toBeLessThan(1440)
  })

  it('Tromsø polar night: no daylight but civil twilight exists', () => {
    expect(dayLengthMinutes('2026-12-21', TROMSO.lat, SUN_ALTITUDE.sunrise)).toBe(0)
    expect(dayLengthMinutes('2026-12-21', TROMSO.lat, SUN_ALTITUDE.civil)).toBeGreaterThan(0)
  })

  it('Tromsø midnight sun → 1440', () => {
    expect(dayLengthMinutes('2026-06-21', TROMSO.lat, SUN_ALTITUDE.sunrise)).toBe(1440)
  })

  it('lower altitude limits always give longer (or equal) days', () => {
    const lens = Object.values(SUN_ALTITUDE).map((a) => dayLengthMinutes('2026-12-04', 45, a))
    expect(lens).toEqual([...lens].sort((a, b) => a - b))
  })

  it('changes smoothly over Dec 31 → Jan 1', () => {
    const a = dayLengthMinutes('2026-12-31', HELSINKI.lat, SUN_ALTITUDE.sunrise)
    const b = dayLengthMinutes('2027-01-01', HELSINKI.lat, SUN_ALTITUDE.sunrise)
    expect(Math.abs(b - a)).toBeLessThanOrEqual(3)
  })

  it('accepts leap day Feb 29', () => {
    const feb29 = dayLengthMinutes('2028-02-29', HELSINKI.lat, SUN_ALTITUDE.sunrise)
    const feb28 = dayLengthMinutes('2028-02-28', HELSINKI.lat, SUN_ALTITUDE.sunrise)
    expect(feb29 - feb28).toBeGreaterThan(0)
    expect(feb29 - feb28).toBeLessThan(6)
  })

  it('is mirrored between hemispheres', () => {
    const north = dayLengthMinutes('2026-12-04', 40, SUN_ALTITUDE.civil)
    const south = dayLengthMinutes('2026-12-04', -40, SUN_ALTITUDE.civil)
    expect(north + south).toBeGreaterThan(1440) // twilight makes both longer than half a day
  })

  it('does not blow up at the exact pole', () => {
    expect(dayLengthMinutes('2026-06-21', 90, SUN_ALTITUDE.sunrise)).toBe(1440)
    expect(dayLengthMinutes('2026-06-21', -90, SUN_ALTITUDE.sunrise)).toBe(0)
  })
})

describe('eventTimesUtc', () => {
  it('Helsinki 4.12.2026 sunrise/sunset within 2 min of Open-Meteo (07:02 / 13:18 UTC)', () => {
    const { rise, set } = eventTimesUtc(
      '2026-12-04',
      HELSINKI.lat,
      HELSINKI.lon,
      SUN_ALTITUDE.sunrise
    )
    expect(Math.abs(minutesBetween(new Date('2026-12-04T07:02:00Z'), rise!))).toBeLessThanOrEqual(2)
    expect(Math.abs(minutesBetween(new Date('2026-12-04T13:18:00Z'), set!))).toBeLessThanOrEqual(2)
  })

  it('civil dawn precedes sunrise and civil dusk follows sunset', () => {
    const sun = eventTimesUtc('2026-12-04', HELSINKI.lat, HELSINKI.lon, SUN_ALTITUDE.sunrise)
    const civil = eventTimesUtc('2026-12-04', HELSINKI.lat, HELSINKI.lon, SUN_ALTITUDE.civil)
    expect(civil.rise!.getTime()).toBeLessThan(sun.rise!.getTime())
    expect(civil.set!.getTime()).toBeGreaterThan(sun.set!.getTime())
  })

  it('western longitude shifts events later in UTC (New York sunrise ~12:03 UTC)', () => {
    const { rise } = eventTimesUtc('2026-12-04', 40.71, -74.0, SUN_ALTITUDE.sunrise)
    expect(hhmm(rise)).toMatch(/^12:0\d$/)
  })

  it('eastern longitude puts sunrise on the previous UTC day (Sydney)', () => {
    const { rise } = eventTimesUtc('2026-12-04', -33.87, 151.21, SUN_ALTITUDE.sunrise)
    expect(rise!.toISOString().slice(0, 10)).toBe('2026-12-03')
  })

  it('returns nulls during polar night and midnight sun', () => {
    expect(eventTimesUtc('2026-12-21', TROMSO.lat, TROMSO.lon, SUN_ALTITUDE.sunrise)).toEqual({
      rise: null,
      set: null,
    })
    expect(eventTimesUtc('2026-06-21', TROMSO.lat, TROMSO.lon, SUN_ALTITUDE.civil)).toEqual({
      rise: null,
      set: null,
    })
  })

  it('returns civil times during polar night', () => {
    const { rise, set } = eventTimesUtc('2026-12-21', TROMSO.lat, TROMSO.lon, SUN_ALTITUDE.civil)
    expect(rise).not.toBeNull()
    expect(set!.getTime()).toBeGreaterThan(rise!.getTime())
  })

  it('returns null for an event that stops occurring mid-transition', () => {
    // Helsinki civil dusk on midsummer still happens; nautical never does
    const nautical = eventTimesUtc('2026-06-21', HELSINKI.lat, HELSINKI.lon, SUN_ALTITUDE.nautical)
    expect(nautical.rise).toBeNull()
  })
})
