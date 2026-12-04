import { describe, it, expect } from 'vitest'
import { buildShareUrl, parseShareParams, stripShareParams } from './share'

const ORIGIN = 'https://daylight.example'
const HELSINKI = { lat: 60.1699, lon: 24.9384, cityName: 'Helsinki', country: 'Finland' }
const TROMSO = { lat: 69.6496, lon: 18.956, cityName: 'Tromsø', country: 'Norway' }

describe('buildShareUrl', () => {
  it('encodes rounded coordinates, name and country', () => {
    expect(buildShareUrl(ORIGIN, HELSINKI)).toBe(
      `${ORIGIN}/?lat=60.17&lon=24.94&name=Helsinki&country=Finland`
    )
  })

  it('escapes special characters in names', () => {
    const url = buildShareUrl(ORIGIN, { ...HELSINKI, cityName: 'Tromsø & Co', country: '' })
    expect(url).toBe(`${ORIGIN}/?lat=60.17&lon=24.94&name=Troms%C3%B8+%26+Co`)
  })

  it('keeps the sign of southern/western coordinates', () => {
    const url = buildShareUrl(ORIGIN, { lat: -33.8688, lon: -70.6693, cityName: '', country: '' })
    expect(url).toBe(`${ORIGIN}/?lat=-33.87&lon=-70.67`)
  })

  it('round-trips through parseShareParams', () => {
    const url = new URL(buildShareUrl(ORIGIN, { ...HELSINKI, cityName: 'Tromsø & Co' }))
    expect(parseShareParams(url.search)).toEqual({
      main: { lat: 60.17, lon: 24.94, cityName: 'Tromsø & Co', country: 'Finland' },
    })
  })
})

describe('parseShareParams', () => {
  it('accepts lat/lon without a name', () => {
    expect(parseShareParams('?lat=69.65&lon=18.96')).toEqual({ main: { lat: 69.65, lon: 18.96 } })
  })

  it('returns null when lat or lon is missing', () => {
    expect(parseShareParams('')).toBeNull()
    expect(parseShareParams('?lat=60')).toBeNull()
    expect(parseShareParams('?lon=24&name=X')).toBeNull()
  })

  it('returns null for non-numeric or out-of-range values', () => {
    expect(parseShareParams('?lat=abc&lon=1')).toBeNull()
    expect(parseShareParams('?lat=91&lon=0')).toBeNull()
    expect(parseShareParams('?lat=0&lon=-180.5')).toBeNull()
    expect(parseShareParams('?lat=Infinity&lon=0')).toBeNull()
  })

  it('accepts the exact boundaries', () => {
    expect(parseShareParams('?lat=-90&lon=180')).toEqual({ main: { lat: -90, lon: 180 } })
  })

  it('ignores blank names and trims/limits long ones', () => {
    expect(parseShareParams('?lat=1&lon=2&name=%20%20')).toEqual({ main: { lat: 1, lon: 2 } })
    const long = parseShareParams(`?lat=1&lon=2&name=${'a'.repeat(300)}`)
    expect(long?.main.cityName).toHaveLength(100)
  })
})

describe('stripShareParams', () => {
  it('removes share params and keeps the path', () => {
    expect(stripShareParams(`${ORIGIN}/?lat=60.17&lon=24.94&name=Helsinki&country=Finland`)).toBe(
      '/'
    )
  })

  it('keeps unrelated params and the hash', () => {
    expect(stripShareParams(`${ORIGIN}/?utm_source=x&lat=1&lon=2#top`)).toBe('/?utm_source=x#top')
  })
})

describe('share links with a comparison city', () => {
  it('appends c-prefixed params after the main city', () => {
    expect(buildShareUrl(ORIGIN, HELSINKI, TROMSO)).toBe(
      `${ORIGIN}/?lat=60.17&lon=24.94&name=Helsinki&country=Finland` +
        '&clat=69.65&clon=18.96&cname=Troms%C3%B8&ccountry=Norway'
    )
  })

  it('omits the comparison city when null', () => {
    expect(buildShareUrl(ORIGIN, HELSINKI, null)).not.toContain('clat')
  })

  it('round-trips both cities', () => {
    const url = new URL(buildShareUrl(ORIGIN, HELSINKI, TROMSO))
    expect(parseShareParams(url.search)).toEqual({
      main: { lat: 60.17, lon: 24.94, cityName: 'Helsinki', country: 'Finland' },
      compare: { lat: 69.65, lon: 18.96, cityName: 'Tromsø', country: 'Norway' },
    })
  })

  it('accepts a lat/lon-only comparison city', () => {
    expect(parseShareParams('?lat=1&lon=2&clat=3&clon=4')).toEqual({
      main: { lat: 1, lon: 2 },
      compare: { lat: 3, lon: 4 },
    })
  })

  it('drops an invalid or partial comparison city but keeps the main one', () => {
    expect(parseShareParams('?lat=1&lon=2&clat=95&clon=4')).toEqual({ main: { lat: 1, lon: 2 } })
    expect(parseShareParams('?lat=1&lon=2&clat=3&cname=X')).toEqual({ main: { lat: 1, lon: 2 } })
  })

  it('ignores a comparison city without a main city', () => {
    expect(parseShareParams('?clat=3&clon=4')).toBeNull()
  })

  it('strips the comparison params too', () => {
    expect(stripShareParams(`${ORIGIN}/?lat=1&lon=2&clat=3&clon=4&cname=X&ccountry=Y&q=1`)).toBe(
      '/?q=1'
    )
  })
})
