import { describe, it, expect } from 'vitest'
import { localDate, nextSunEvent, sunNotification } from './notify'

const HKI = { lat: 60.17, lon: 24.94, offset: 2 * 3600 } // EET
const at = (iso: string) => Date.parse(iso)
const hhmm = (d: Date) => d.toISOString().slice(11, 16)

describe('localDate', () => {
  it('shifts the UTC instant by the location offset', () => {
    expect(localDate(at('2026-12-04T23:30:00Z'), HKI.offset)).toBe('2026-12-05')
    expect(localDate(at('2026-12-04T03:00:00Z'), -5 * 3600)).toBe('2026-12-03')
  })
})

describe('nextSunEvent', () => {
  // Helsinki 4.12.2026: sunrise 07:02 UTC, sunset 13:18 UTC (matches Open-Meteo)
  it('returns today’s sunrise before dawn', () => {
    const e = nextSunEvent(at('2026-12-04T04:00:00Z'), HKI.lat, HKI.lon, HKI.offset)!
    expect(e.type).toBe('sunrise')
    expect(e.date).toBe('2026-12-04')
    expect(hhmm(e.at)).toBe('07:02')
  })

  it('returns today’s sunset during the day', () => {
    const e = nextSunEvent(at('2026-12-04T10:00:00Z'), HKI.lat, HKI.lon, HKI.offset)!
    expect(e.type).toBe('sunset')
    expect(hhmm(e.at)).toBe('13:18')
  })

  it('returns tomorrow’s sunrise after sunset', () => {
    const e = nextSunEvent(at('2026-12-04T18:00:00Z'), HKI.lat, HKI.lon, HKI.offset)!
    expect(e).toMatchObject({ type: 'sunrise', date: '2026-12-05' })
  })

  it('is strictly after now (an event at this exact instant is skipped)', () => {
    const first = nextSunEvent(at('2026-12-04T04:00:00Z'), HKI.lat, HKI.lon, HKI.offset)!
    const next = nextSunEvent(first.at.getTime(), HKI.lat, HKI.lon, HKI.offset)!
    expect(next.type).toBe('sunset')
  })

  it('crosses New Year', () => {
    const e = nextSunEvent(at('2026-12-31T20:00:00Z'), HKI.lat, HKI.lon, HKI.offset)!
    expect(e.date).toBe('2027-01-01')
  })

  it('handles locations whose sunrise is on the previous UTC day (Sydney)', () => {
    const e = nextSunEvent(at('2026-12-04T12:00:00Z'), -33.87, 151.21, 11 * 3600)!
    expect(e).toMatchObject({ type: 'sunrise', date: '2026-12-05' })
    expect(e.at.toISOString().slice(0, 10)).toBe('2026-12-04') // 18:37 UTC
  })

  it('returns null during polar night (no event within the look-ahead)', () => {
    expect(nextSunEvent(at('2026-12-21T12:00:00Z'), 69.65, 18.96, 3600)).toBeNull()
  })

  it('finds the first event after midnight sun ends (sun dips around midnight on 26.7.)', () => {
    const e = nextSunEvent(at('2026-07-24T12:00:00Z'), 69.65, 18.96, 2 * 3600)!
    expect(e.date).toBe('2026-07-26')
  })
})

describe('sunNotification', () => {
  const event = {
    type: 'sunset' as const,
    at: new Date('2026-12-04T13:18:00Z'),
    date: '2026-12-04',
  }

  it('uses the location’s local clock time', () => {
    expect(sunNotification(event, 'Helsinki', HKI.offset)).toEqual({
      title: 'Sunset in Helsinki',
      body: 'The sun sets at 15:18.',
      tag: 'daylight-sunset-2026-12-04',
    })
  })

  it('words sunrise differently', () => {
    const n = sunNotification({ ...event, type: 'sunrise' }, 'Helsinki', HKI.offset)
    expect(n.title).toBe('Sunrise in Helsinki')
    expect(n.body).toMatch(/^The sun rises at \d\d:\d\d/)
    expect(n.tag).toBe('daylight-sunrise-2026-12-04')
  })
})
