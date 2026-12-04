import axios from 'axios'
import type { GeocodingResult, Location } from '@/types'
import { formatCoords } from './location'

const GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1'

interface NominatimResponse {
  /** Absent when Nominatim answers `{ "error": "Unable to geocode" }` (open sea etc.). */
  address?: {
    city?: string
    town?: string
    village?: string
    municipality?: string
    country?: string
  }
}

interface OpenMeteoGeocodingResponse {
  results?: Array<{
    id: number
    name: string
    country: string
    latitude: number
    longitude: number
  }>
}

export async function reverseGeocode(lat: number, lon: number): Promise<Location> {
  const { data } = await axios.get<NominatimResponse>('/api/reverse-geocode', {
    params: { lat, lon },
  })
  const address = data.address ?? {}
  return {
    lat,
    lon,
    cityName:
      address.city ??
      address.town ??
      address.village ??
      address.municipality ??
      formatCoords(lat, lon),
    country: address.country ?? '',
  }
}

export async function searchCities(query: string): Promise<GeocodingResult[]> {
  const { data } = await axios.get<OpenMeteoGeocodingResponse>(`${GEOCODING_BASE}/search`, {
    params: { name: query, count: 5, language: 'en', format: 'json' },
  })
  return data.results ?? []
}
