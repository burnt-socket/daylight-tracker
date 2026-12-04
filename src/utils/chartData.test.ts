import { describe, it, expect } from 'vitest'
import { buildChartPoints, twilightTotals } from './chartData'
import type { DaylightDay } from '@/types'

const day = (date: string, durationMinutes: number): DaylightDay => ({
  date,
  sunrise: '',
  sunset: '',
  durationMinutes,
})

const stackTop = (p: ReturnType<typeof buildChartPoints>[number]) =>
  p.hours + (p.civilBand ?? 0) + (p.nauticalBand ?? 0) + (p.astronomicalBand ?? 0)

describe('twilightTotals', () => {
  it('returns increasing cumulative totals', () => {
    const t = twilightTotals('2026-12-04', 60.17)
    expect(t.civilMin).toBeLessThan(t.nauticalMin)
    expect(t.nauticalMin).toBeLessThan(t.astronomicalMin)
  })
})

describe('buildChartPoints', () => {
  it('maps API minutes to hours without twilight when latitude is null', () => {
    const [p] = buildChartPoints([day('2026-12-04', 376)], null)
    expect(p).toEqual({ date: '2026-12-04', hours: 6.27, daylightMin: 376 })
  })

  it('adds non-negative twilight bands on top of API daylight', () => {
    const [p] = buildChartPoints([day('2026-12-04', 376)], 60.17)
    expect(p!.civilBand).toBeGreaterThan(1.5)
    expect(p!.nauticalBand).toBeGreaterThan(1.5)
    expect(p!.astronomicalBand).toBeGreaterThan(1)
    expect(p!.twilight?.civilMin).toBe(487)
  })

  it('keeps the stack at 24 h when there is no astronomical night', () => {
    const [p] = buildChartPoints([day('2026-06-21', 1136)], 60.17)
    expect(stackTop(p!)).toBeCloseTo(24, 1)
    expect(p!.astronomicalBand).toBe(0)
  })

  it('never exceeds 24 h even if the API reports more daylight than the calc', () => {
    const [p] = buildChartPoints([day('2026-06-21', 1150)], 60.17)
    expect(stackTop(p!)).toBeLessThanOrEqual(24.02)
    expect(p!.civilBand).toBeGreaterThanOrEqual(0)
  })

  it('has zero bands during midnight sun', () => {
    const [p] = buildChartPoints([day('2026-06-21', 1440)], 69.65)
    expect([p!.civilBand, p!.nauticalBand, p!.astronomicalBand]).toEqual([0, 0, 0])
  })

  it('shows civil twilight during polar night with zero daylight', () => {
    const [p] = buildChartPoints([day('2026-12-21', 0)], 69.65)
    expect(p!.hours).toBe(0)
    expect(p!.civilBand).toBeGreaterThan(3)
  })

  it('returns an empty array for empty input', () => {
    expect(buildChartPoints([], 60)).toEqual([])
  })
})
