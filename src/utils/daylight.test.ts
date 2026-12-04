import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import {
  calcDurationMinutes,
  formatDuration,
  formatDelta,
  formatDurationDiff,
  minutesToHours,
  getSolsticesAndEquinoxes,
  getMonthStartTicks,
} from './daylight'

describe('getMonthStartTicks', () => {
  it('returns only first-of-month dates', () => {
    const dates = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2027-01-01']
    expect(getMonthStartTicks(dates)).toEqual(['2026-12-01', '2027-01-01'])
  })

  it('handles year boundary Dec 31 → Jan 1', () => {
    expect(getMonthStartTicks(['2026-12-31', '2027-01-01'])).toEqual(['2027-01-01'])
  })

  it('includes Mar 1 after leap day Feb 29', () => {
    expect(getMonthStartTicks(['2028-02-28', '2028-02-29', '2028-03-01'])).toEqual(['2028-03-01'])
  })

  it('does not match day 01 inside other days like the 10th or 21st', () => {
    expect(getMonthStartTicks(['2026-01-10', '2026-01-21', '2026-01-31'])).toEqual([])
  })

  it('returns 12 ticks for a full contiguous year of data', () => {
    const dates: string[] = []
    const d = new Date(Date.UTC(2026, 4, 26))
    for (let i = 0; i < 366; i++) {
      dates.push(d.toISOString().slice(0, 10))
      d.setUTCDate(d.getUTCDate() + 1)
    }
    const ticks = getMonthStartTicks(dates)
    expect(ticks).toHaveLength(12)
    expect(ticks[0]).toBe('2026-06-01')
    expect(ticks[ticks.length - 1]).toBe('2027-05-01')
  })

  it('returns empty array for empty input', () => {
    expect(getMonthStartTicks([])).toEqual([])
  })
})

describe('calcDurationMinutes across browser DST changes', () => {
  const originalTz = process.env.TZ
  beforeAll(() => {
    // Browser in Finland: EET→EEST on 2026-03-29, EEST→EET on 2026-10-25
    process.env.TZ = 'Europe/Helsinki'
  })
  afterAll(() => {
    process.env.TZ = originalTz
  })

  it('returns 24h for a midnight-sun day spanning spring-forward', () => {
    expect(calcDurationMinutes('2026-03-29T00:00', '2026-03-30T00:00')).toBe(1440)
  })

  it('returns 24h for a midnight-sun day spanning fall-back', () => {
    expect(calcDurationMinutes('2026-10-25T00:00', '2026-10-26T00:00')).toBe(1440)
  })

  it('ignores browser DST hour when sunrise is before and sunset after the jump', () => {
    expect(calcDurationMinutes('2026-03-29T02:30', '2026-03-29T20:00')).toBe(1050)
  })

  it('respects an explicit offset when one is present', () => {
    expect(calcDurationMinutes('2026-03-29T00:00+02:00', '2026-03-30T00:00+03:00')).toBe(1380)
  })
})

describe('calcDurationMinutes', () => {
  it('calculates duration for a normal summer day', () => {
    expect(calcDurationMinutes('2024-06-21T04:30', '2024-06-21T22:30')).toBe(1080)
  })

  it('calculates duration for a short winter day', () => {
    expect(calcDurationMinutes('2024-12-21T09:30', '2024-12-21T14:00')).toBe(270)
  })

  it('calculates duration for Dec 31', () => {
    expect(calcDurationMinutes('2024-12-31T08:45', '2024-12-31T15:15')).toBe(390)
  })

  it('handles near-midnight-sun extreme long day (~23h)', () => {
    expect(calcDurationMinutes('2024-06-21T00:30', '2024-06-21T23:30')).toBe(1380)
  })

  it('returns 0 for identical sunrise and sunset', () => {
    expect(calcDurationMinutes('2024-01-01T12:00', '2024-01-01T12:00')).toBe(0)
  })
})

describe('formatDuration', () => {
  it('formats hours and minutes', () => {
    expect(formatDuration(462)).toBe('7h 42m')
  })

  it('formats exactly one hour', () => {
    expect(formatDuration(60)).toBe('1h 0m')
  })

  it('formats zero minutes', () => {
    expect(formatDuration(0)).toBe('0h 0m')
  })

  it('formats a long polar day', () => {
    expect(formatDuration(1380)).toBe('23h 0m')
  })

  it('formats a typical winter day', () => {
    expect(formatDuration(270)).toBe('4h 30m')
  })
})

describe('formatDelta', () => {
  it('formats a positive delta with sign', () => {
    expect(formatDelta(3)).toBe('+3 min vs yesterday')
  })

  it('formats a negative delta', () => {
    expect(formatDelta(-1)).toBe('-1 min vs yesterday')
  })

  it('returns special string for zero delta', () => {
    expect(formatDelta(0)).toBe('Same as yesterday')
  })

  it('formats large positive delta', () => {
    expect(formatDelta(15)).toBe('+15 min vs yesterday')
  })
})

describe('minutesToHours', () => {
  it('converts whole hours', () => {
    expect(minutesToHours(120)).toBe(2)
  })

  it('rounds to 2 decimal places', () => {
    expect(minutesToHours(90)).toBe(1.5)
  })

  it('handles a typical summer day duration', () => {
    expect(minutesToHours(1044)).toBe(17.4)
  })

  it('handles zero', () => {
    expect(minutesToHours(0)).toBe(0)
  })
})

describe('getSolsticesAndEquinoxes', () => {
  it('returns exactly 4 events per year', () => {
    expect(getSolsticesAndEquinoxes(2024)).toHaveLength(4)
  })

  it('returns 2 solstices and 2 equinoxes', () => {
    const events = getSolsticesAndEquinoxes(2024)
    expect(events.filter((e) => e.type === 'solstice')).toHaveLength(2)
    expect(events.filter((e) => e.type === 'equinox')).toHaveLength(2)
  })

  it('all dates belong to the requested year', () => {
    const events = getSolsticesAndEquinoxes(2025)
    events.forEach((e) => expect(e.date.startsWith('2025-')).toBe(true))
  })

  it('returns events in chronological order', () => {
    const events = getSolsticesAndEquinoxes(2024)
    const dates = events.map((e) => e.date)
    expect(dates).toEqual([...dates].sort())
  })

  it('summer solstice is in June', () => {
    const events = getSolsticesAndEquinoxes(2024)
    const junSol = events.find((e) => e.type === 'solstice' && e.date.includes('-06-'))
    expect(junSol).toBeDefined()
  })

  it('winter solstice is in December', () => {
    const events = getSolsticesAndEquinoxes(2024)
    const decSol = events.find((e) => e.type === 'solstice' && e.date.includes('-12-'))
    expect(decSol).toBeDefined()
  })

  it('labels events with type and European day.month', () => {
    expect(getSolsticesAndEquinoxes(2026).map((e) => e.label)).toEqual([
      'Eq 20.3.',
      'Sol 21.6.',
      'Eq 22.9.',
      'Sol 21.12.',
    ])
  })

  it('each event has a non-empty label', () => {
    const events = getSolsticesAndEquinoxes(2024)
    events.forEach((e) => expect(e.label.length).toBeGreaterThan(0))
  })
})

describe('formatDurationDiff', () => {
  it('formats longer differences with hours', () => {
    expect(formatDurationDiff(133)).toBe('+2h 13m')
  })

  it('formats sub-hour differences in minutes only', () => {
    expect(formatDurationDiff(-25)).toBe('−25m')
  })

  it('formats exactly one hour', () => {
    expect(formatDurationDiff(-60)).toBe('−1h 0m')
  })

  it('formats zero as ±0m', () => {
    expect(formatDurationDiff(0)).toBe('±0m')
  })
})
