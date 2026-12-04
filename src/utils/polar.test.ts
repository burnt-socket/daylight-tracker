import { describe, it, expect } from 'vitest'
import { getPolarState, polarPeriodBounds, polarPeriodEnd, POLAR_LABEL } from './polar'

const TROMSO_LAT = 69.65

describe('getPolarState', () => {
  it('is polar night with zero daylight', () => {
    expect(getPolarState(0)).toBe('polar-night')
  })

  it('is midnight sun with a full day of daylight', () => {
    expect(getPolarState(1440)).toBe('midnight-sun')
  })

  it('is null for ordinary days, including very short and very long ones', () => {
    expect(getPolarState(1)).toBeNull()
    expect(getPolarState(376)).toBeNull()
    expect(getPolarState(1439)).toBeNull()
  })

  it('has a label for each state', () => {
    expect(POLAR_LABEL['polar-night']).toBe('Polar night')
    expect(POLAR_LABEL['midnight-sun']).toBe('Midnight sun')
  })
})

describe('polarPeriodEnd', () => {
  // Reference: Open-Meteo archive for Tromsø — first daylight 15.1.2026, first sunset 26.7.2026
  it('finds the first sunrise after polar night across the year boundary', () => {
    expect(polarPeriodEnd('2025-12-04', TROMSO_LAT, 'polar-night')).toBe('2026-01-15')
  })

  it('returns the next day when polar night ends tomorrow', () => {
    expect(polarPeriodEnd('2026-01-14', TROMSO_LAT, 'polar-night')).toBe('2026-01-15')
  })

  it('finds the first sunset after midnight sun', () => {
    expect(polarPeriodEnd('2026-06-21', TROMSO_LAT, 'midnight-sun')).toBe('2026-07-26')
  })

  it('works in the southern hemisphere (Antarctic winter)', () => {
    const end = polarPeriodEnd('2026-06-21', -75, 'polar-night')
    expect(end! > '2026-07-01' && end! < '2026-09-01').toBe(true)
  })

  it('finds the end of the six-month polar day at the North Pole', () => {
    expect(polarPeriodEnd('2026-06-21', 90, 'midnight-sun')).toMatch(/^2026-09-2\d$/)
  })

  it('returns null for an invalid date', () => {
    expect(polarPeriodEnd('nope', TROMSO_LAT, 'polar-night')).toBeNull()
  })
})

describe('polarPeriodBounds', () => {
  // Reference (Open-Meteo archive, Tromsø): last daylight 27.11.2025 by the calc → polar night
  // 27.11.2025–14.1.2026; midnight sun 18.5.–25.7.2026
  it('finds the whole polar night around the December solstice', () => {
    const run = polarPeriodBounds('2025-12-21', TROMSO_LAT, 'polar-night')
    expect(run?.to).toBe('2026-01-14')
    expect(run?.from).toMatch(/^2025-11-2[6-8]$/)
    expect(run!.days).toBeGreaterThan(45)
  })

  it('finds the whole midnight-sun period around the June solstice', () => {
    expect(polarPeriodBounds('2026-06-21', TROMSO_LAT, 'midnight-sun')).toEqual({
      from: '2026-05-18',
      to: '2026-07-25',
      days: 69,
    })
  })

  it('returns null for an invalid date', () => {
    expect(polarPeriodBounds('nope', TROMSO_LAT, 'polar-night')).toBeNull()
  })
})
