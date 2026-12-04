import { describe, it, expect } from 'vitest'
import { upcomingEvents, yearStats } from './stats'

const HELSINKI = 60.17

describe('upcomingEvents', () => {
  it('lists the next four events in date order with days left', () => {
    const events = upcomingEvents('2026-12-04')
    expect(events.map((e) => [e.date, e.daysUntil])).toEqual([
      ['2026-12-21', 17],
      ['2027-03-20', 106],
      ['2027-06-21', 199],
      ['2027-09-22', 292],
    ])
  })

  it('counts an event happening today as 0 days away', () => {
    expect(upcomingEvents('2026-06-21')[0]).toMatchObject({ date: '2026-06-21', daysUntil: 0 })
  })

  it('rolls into next year on Dec 31', () => {
    expect(upcomingEvents('2026-12-31')[0]!.date).toBe('2027-03-20')
    expect(upcomingEvents('2026-12-31')).toHaveLength(4)
  })

  it('handles leap day', () => {
    expect(upcomingEvents('2028-02-29')[0]).toMatchObject({ date: '2028-03-20', daysUntil: 20 })
  })
})

describe('yearStats', () => {
  it('Helsinki: June longest, December shortest, swing ~13 h', () => {
    const stats = yearStats('2026-12-04', HELSINKI)!
    expect(stats.longest.event.date).toBe('2027-06-21')
    expect(stats.shortest.event.date).toBe('2026-12-21')
    expect(stats.longest.minutes).toBeGreaterThan(18 * 60)
    expect(stats.shortest.minutes).toBeLessThan(6 * 60)
    expect(stats.swingMinutes).toBe(stats.longest.minutes - stats.shortest.minutes)
    expect(stats.nextEquinox.date).toBe('2027-03-20')
    expect(stats.longest.polar).toBeUndefined()
  })

  it('southern hemisphere: December is the longest day', () => {
    const stats = yearStats('2026-12-04', -33.87)!
    expect(stats.longest.event.date).toBe('2026-12-21')
    expect(stats.shortest.event.date).toBe('2027-06-21')
  })

  it('Tromsø: both extremes are polar periods with their full span', () => {
    const stats = yearStats('2026-12-04', 69.65)!
    expect(stats.shortest).toMatchObject({ minutes: 0, polar: { state: 'polar-night' } })
    expect(stats.shortest.polar!.to).toBe('2027-01-14')
    expect(stats.shortest.polar!.startsIn).toBeLessThan(0) // already under way on 4.12.
    expect(stats.longest).toMatchObject({
      minutes: 1440,
      polar: {
        state: 'midnight-sun',
        from: '2027-05-18',
        to: '2027-07-25',
        days: 69,
        startsIn: 165,
      },
    })
    expect(stats.swingMinutes).toBe(1440)
  })

  it('equator: swing of at most a couple of minutes', () => {
    expect(yearStats('2026-12-04', 0)!.swingMinutes).toBeLessThanOrEqual(2)
  })

  it('returns null / no events for an invalid date', () => {
    expect(upcomingEvents('nope')).toEqual([])
    expect(yearStats('nope', HELSINKI)).toBeNull()
  })
})
