import { describe, it, expect } from 'vitest'
import { addFavorite, isFavorite, locationKey, MAX_FAVORITES, removeFavorite } from './location'
import type { Location } from '@/types'

const place = (cityName: string, lat: number, lon: number): Location => ({
  cityName,
  country: 'X',
  lat,
  lon,
})
const HELSINKI = place('Helsinki', 60.1699, 24.9384)

describe('locationKey', () => {
  it('rounds to two decimals', () => {
    expect(locationKey(HELSINKI)).toBe('60.17,24.94')
  })

  it('treats nearby coordinates (same ~1 km cell) as equal', () => {
    expect(locationKey({ lat: 60.1712, lon: 24.9351 })).toBe(locationKey(HELSINKI))
  })

  it('keeps the sign for southern/western coordinates', () => {
    expect(locationKey({ lat: -33.8688, lon: -70.6693 })).toBe('-33.87,-70.67')
  })

  it('normalises negative zero', () => {
    expect(locationKey({ lat: -0.001, lon: -0.004 })).toBe('0.00,0.00')
  })
})

describe('favorites list', () => {
  it('adds a new place', () => {
    expect(addFavorite([], HELSINKI)).toEqual([HELSINKI])
  })

  it('does not add a duplicate (by rounded coordinates)', () => {
    const list = [HELSINKI]
    expect(addFavorite(list, place('Helsinki centre', 60.171, 24.941))).toBe(list)
  })

  it(`stops at ${MAX_FAVORITES} entries`, () => {
    const full = Array.from({ length: MAX_FAVORITES }, (_, i) => place(`P${i}`, i, i))
    expect(addFavorite(full, HELSINKI)).toBe(full)
  })

  it('isFavorite matches by rounded coordinates', () => {
    expect(isFavorite([HELSINKI], { lat: 60.17, lon: 24.94 })).toBe(true)
    expect(isFavorite([HELSINKI], { lat: 61.5, lon: 23.76 })).toBe(false)
  })

  it('removes by rounded coordinates and keeps the rest in order', () => {
    const tampere = place('Tampere', 61.4978, 23.761)
    const oulu = place('Oulu', 65.0121, 25.4651)
    expect(removeFavorite([HELSINKI, tampere, oulu], { lat: 61.5, lon: 23.76 })).toEqual([
      HELSINKI,
      oulu,
    ])
  })

  it('remove is a no-op for unknown places', () => {
    expect(removeFavorite([HELSINKI], { lat: 0, lon: 0 })).toEqual([HELSINKI])
  })
})
