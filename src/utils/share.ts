import type { Coordinates, Location } from '@/types'

const PARAMS = ['lat', 'lon', 'name', 'country'] as const

/** A location decoded from a share link; the name is optional (lat/lon-only links work too). */
export interface SharedLocation extends Coordinates {
  cityName?: string
  country?: string
}

/**
 * `https://host/?lat=60.17&lon=24.94&name=Helsinki&country=Finland`. Coordinates are rounded
 * to 2 decimals (~1 km) so a link made from browser geolocation doesn't reveal an exact spot.
 */
export function buildShareUrl(origin: string, loc: Location): string {
  const params = new URLSearchParams({ lat: loc.lat.toFixed(2), lon: loc.lon.toFixed(2) })
  if (loc.cityName) params.set('name', loc.cityName)
  if (loc.country) params.set('country', loc.country)
  return `${origin}/?${params.toString()}`
}

/** Reads a share link's query string; `null` unless lat/lon are present and in range. */
export function parseShareParams(search: string): SharedLocation | null {
  const params = new URLSearchParams(search)
  const latRaw = params.get('lat')
  const lonRaw = params.get('lon')
  if (!latRaw || !lonRaw) return null
  const lat = Number(latRaw)
  const lon = Number(lonRaw)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  const cityName = params.get('name')?.trim().slice(0, 100) || undefined
  const country = params.get('country')?.trim().slice(0, 100) || undefined
  return { lat, lon, ...(cityName && { cityName }), ...(country && { country }) }
}

/** The same URL without share parameters (other query params and the hash are kept). */
export function stripShareParams(href: string): string {
  const url = new URL(href)
  PARAMS.forEach((p) => url.searchParams.delete(p))
  return url.pathname + url.search + url.hash
}
