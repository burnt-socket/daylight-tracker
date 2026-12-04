import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import {
  formatDateEu,
  formatDayMonthEu,
  formatWeekdayDateEu,
  formatDateTimeUtcEu,
  formatClockAtOffset,
  formatDaysUntil,
  formatDateRangeEu,
} from './format'

describe('formatDateEu', () => {
  it('formats a two-digit day and month', () => {
    expect(formatDateEu('2026-12-20')).toBe('20.12.2026')
  })

  it('drops leading zeros from single-digit day and month', () => {
    expect(formatDateEu('2026-03-04')).toBe('4.3.2026')
  })

  it('handles Dec 31', () => {
    expect(formatDateEu('2026-12-31')).toBe('31.12.2026')
  })

  it('handles leap day Feb 29', () => {
    expect(formatDateEu('2028-02-29')).toBe('29.2.2028')
  })

  it('returns invalid input unchanged', () => {
    expect(formatDateEu('not-a-date')).toBe('not-a-date')
    expect(formatDateEu('')).toBe('')
  })
})

describe('formatDayMonthEu', () => {
  it('formats day and month with trailing dot', () => {
    expect(formatDayMonthEu('2026-06-21')).toBe('21.6.')
    expect(formatDayMonthEu('2026-12-01')).toBe('1.12.')
  })

  it('returns invalid input unchanged', () => {
    expect(formatDayMonthEu('2026-13-45')).toBe('2026-13-45')
  })
})

describe('formatWeekdayDateEu', () => {
  it('prefixes the weekday name', () => {
    expect(formatWeekdayDateEu('2026-12-04')).toBe('Friday 4.12.2026')
  })

  it('handles leap day', () => {
    expect(formatWeekdayDateEu('2028-02-29')).toBe('Tuesday 29.2.2028')
  })
})

describe('formatDateTimeUtcEu', () => {
  const originalTz = process.env.TZ
  beforeAll(() => {
    // Browser ahead of UTC must not shift the date or hour
    process.env.TZ = 'Pacific/Auckland'
  })
  afterAll(() => {
    process.env.TZ = originalTz
  })

  it('formats in UTC regardless of browser timezone', () => {
    expect(formatDateTimeUtcEu('2026-12-04T10:05:00.000Z')).toBe('4.12.2026 10:05')
  })

  it('keeps Dec 31 late evening on Dec 31', () => {
    expect(formatDateTimeUtcEu('2026-12-31T23:59:00.000Z')).toBe('31.12.2026 23:59')
  })

  it('returns invalid input unchanged', () => {
    expect(formatDateTimeUtcEu('garbage')).toBe('garbage')
  })
})

describe('formatClockAtOffset', () => {
  it('shifts a UTC instant to the location offset', () => {
    expect(formatClockAtOffset(new Date('2026-12-04T07:02:00Z'), 2 * 3600)).toBe('09:02')
  })

  it('wraps past midnight', () => {
    expect(formatClockAtOffset(new Date('2026-06-20T23:01:00Z'), 3 * 3600)).toBe('02:01')
  })

  it('handles negative offsets', () => {
    expect(formatClockAtOffset(new Date('2026-12-04T12:03:00Z'), -5 * 3600)).toBe('07:03')
  })

  it('handles half-hour offsets', () => {
    expect(formatClockAtOffset(new Date('2026-12-04T00:00:00Z'), 5.5 * 3600)).toBe('05:30')
  })

  it('returns a dash for missing or invalid instants', () => {
    expect(formatClockAtOffset(null, 0)).toBe('—')
    expect(formatClockAtOffset(new Date('nope'), 0)).toBe('—')
  })
})

describe('formatDaysUntil', () => {
  it('phrases today, tomorrow and later days', () => {
    expect(formatDaysUntil(0)).toBe('today')
    expect(formatDaysUntil(1)).toBe('tomorrow')
    expect(formatDaysUntil(17)).toBe('in 17 days')
  })

  it('reads negative values as ongoing', () => {
    expect(formatDaysUntil(-3)).toBe('now')
  })
})

describe('formatDateRangeEu', () => {
  it('writes the year once within a year', () => {
    expect(formatDateRangeEu('2027-05-18', '2027-07-25')).toBe('18.5.–25.7.2027')
  })

  it('writes both years across a year boundary', () => {
    expect(formatDateRangeEu('2026-11-28', '2027-01-14')).toBe('28.11.2026–14.1.2027')
  })
})
