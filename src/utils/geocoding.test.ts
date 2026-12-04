import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { reverseGeocode, searchCities } from './geocoding'

vi.mock('axios')
const mockedGet = vi.mocked(axios.get)

beforeEach(() => {
  mockedGet.mockReset()
})

describe('reverseGeocode', () => {
  it('calls the same-origin proxy, never Nominatim directly', async () => {
    mockedGet.mockResolvedValue({ data: { address: { city: 'Helsinki', country: 'Finland' } } })
    await reverseGeocode(60.17, 24.94)
    expect(mockedGet).toHaveBeenCalledWith('/api/reverse-geocode', {
      params: { lat: 60.17, lon: 24.94 },
    })
  })

  it('uses city when present', async () => {
    mockedGet.mockResolvedValue({
      data: { address: { city: 'Helsinki', town: 'X', village: 'Y', country: 'Finland' } },
    })
    expect(await reverseGeocode(60.17, 24.94)).toEqual({
      lat: 60.17,
      lon: 24.94,
      cityName: 'Helsinki',
      country: 'Finland',
    })
  })

  it('falls back to town when city is missing', async () => {
    mockedGet.mockResolvedValue({ data: { address: { town: 'Rovaniemi', country: 'Finland' } } })
    expect((await reverseGeocode(66.5, 25.73)).cityName).toBe('Rovaniemi')
  })

  it('falls back to village when city and town are missing', async () => {
    mockedGet.mockResolvedValue({
      data: { address: { village: 'Kilpisjärvi', country: 'Finland' } },
    })
    expect((await reverseGeocode(69.05, 20.79)).cityName).toBe('Kilpisjärvi')
  })

  it('falls back to municipality', async () => {
    mockedGet.mockResolvedValue({ data: { address: { municipality: 'Enontekiö' } } })
    expect((await reverseGeocode(68.4, 23.6)).cityName).toBe('Enontekiö')
  })

  it('uses a coordinate label and empty country when address is empty', async () => {
    mockedGet.mockResolvedValue({ data: { address: {} } })
    const result = await reverseGeocode(60.5, -20.25)
    expect(result.cityName).toBe('60.50°N 20.25°W')
    expect(result.country).toBe('')
  })

  it('handles Nominatim "Unable to geocode" responses without an address', async () => {
    mockedGet.mockResolvedValue({ data: { error: 'Unable to geocode' } })
    expect((await reverseGeocode(-45, 150)).cityName).toBe('45.00°S 150.00°E')
  })

  it('propagates request errors', async () => {
    mockedGet.mockRejectedValue(new Error('Network Error'))
    await expect(reverseGeocode(1, 2)).rejects.toThrow('Network Error')
  })
})

describe('searchCities', () => {
  it('queries Open-Meteo geocoding with expected params', async () => {
    mockedGet.mockResolvedValue({ data: { results: [] } })
    await searchCities('Kilpis')
    expect(mockedGet).toHaveBeenCalledWith('https://geocoding-api.open-meteo.com/v1/search', {
      params: { name: 'Kilpis', count: 5, language: 'en', format: 'json' },
    })
  })

  it('returns results from the response', async () => {
    const results = [
      { id: 1, name: 'Kilpisjärvi', country: 'Finland', latitude: 69.05, longitude: 20.79 },
    ]
    mockedGet.mockResolvedValue({ data: { results } })
    expect(await searchCities('Kilpisjärvi')).toEqual(results)
  })

  it('returns an empty array when the API omits results (no matches)', async () => {
    mockedGet.mockResolvedValue({ data: {} })
    expect(await searchCities('zzzzzz')).toEqual([])
  })

  it('propagates request errors', async () => {
    mockedGet.mockRejectedValue(new Error('Request failed with status code 500'))
    await expect(searchCities('Oulu')).rejects.toThrow('500')
  })
})
