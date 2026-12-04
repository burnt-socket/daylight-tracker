import { describe, it, expect } from 'vitest'
import { getMirrorDate, nearestSolstice } from './mirror'
import { dayLengthMinutes, SUN_ALTITUDE } from './solar'

// Chart range as of 4.12.2026: 6 months back, 6 months forward
const START = '2026-06-04'
const END = '2027-06-04'

describe('nearestSolstice', () => {
  it('picks December for early February', () => {
    expect(nearestSolstice('2027-02-01')).toBe('2026-12-21')
  })

  it('picks June for early May', () => {
    expect(nearestSolstice('2026-05-01')).toBe('2026-06-21')
  })

  it('looks into next year from late December', () => {
    expect(nearestSolstice('2026-12-31')).toBe('2026-12-21')
    expect(nearestSolstice('2027-01-01')).toBe('2026-12-21')
  })

  it('breaks an exact tie towards the later solstice (22.3. is 91 days from both)', () => {
    expect(nearestSolstice('2027-03-22')).toBe('2027-06-21')
  })
})

describe('getMirrorDate', () => {
  it('reflects 1.2. across the December solstice to 9.11.', () => {
    expect(getMirrorDate('2027-02-01', START, END)).toBe('2026-11-09')
  })

  it('reflects 1.5. across the June solstice to 11.8. (shifted into range)', () => {
    expect(getMirrorDate('2027-05-01', START, END)).toBe('2026-08-11')
  })

  it('returns the solstice itself for a solstice', () => {
    expect(getMirrorDate('2026-12-21', START, END)).toBe('2026-12-21')
  })

  it('maps the March equinox to the September equinox', () => {
    const mirror = getMirrorDate('2027-03-20', START, END)
    expect(mirror).toMatch(/^2026-09-2[0-4]$/)
  })

  it('handles Dec 31 → 11.12.', () => {
    expect(getMirrorDate('2026-12-31', START, END)).toBe('2026-12-11')
  })

  it('handles leap day Feb 29', () => {
    expect(getMirrorDate('2028-02-29', '2027-09-01', '2028-08-31')).toBe('2027-10-12')
  })

  it('shifts a year forward when the reflection falls before the range', () => {
    // 10.7.2026 → 2.6.2026, before 4.6.2026 → 2.6.2027
    expect(getMirrorDate('2026-07-10', START, END)).toBe('2027-06-02')
  })

  it('returns null when neither year fits a short range', () => {
    expect(getMirrorDate('2026-06-25', '2026-06-20', '2027-06-01')).toBeNull()
  })

  it('shifts a year back when the reflection falls after the range', () => {
    expect(getMirrorDate('2027-05-30', START, END)).toBe('2026-07-13')
  })

  it('returns null for an invalid date', () => {
    expect(getMirrorDate('nope', START, END)).toBeNull()
  })

  it('mirror day has (nearly) the same day length', () => {
    for (const d of ['2027-02-01', '2026-10-15', '2027-04-10', '2026-08-01']) {
      const m = getMirrorDate(d, START, END)!
      const a = dayLengthMinutes(d, 60.17, SUN_ALTITUDE.sunrise)
      const b = dayLengthMinutes(m, 60.17, SUN_ALTITUDE.sunrise)
      expect(Math.abs(a - b)).toBeLessThanOrEqual(15)
    }
  })
})
