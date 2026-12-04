import type { Coordinates, Location } from '@/types'

/** Param names for the main city (`''`) and the comparison city (`'c'`). */
type Prefix = '' | 'c'
const PREFIXES: Prefix[] = ['', 'c']
const FIELDS = ['lat', 'lon', 'name', 'country'] as const

/** A location decoded from a share link; the name is optional (lat/lon-only links work too). */
export interface SharedLocation extends Coordinates {
  cityName?: string
  country?: string
}

export interface SharedView {
  main: SharedLocation
  compare?: SharedLocation
}

/**
 * `https://host/?lat=60.17&lon=24.94&name=Helsinki&country=Finland[&clat=…&clon=…&cname=…]`.
 * Coordinates are rounded to 2 decimals (~1 km) so a link made from browser geolocation
 * doesn't reveal an exact spot.
 */
export function buildShareUrl(origin: string, main: Location, compare?: Location | null): string {
  const params = new URLSearchParams()
  writeLocation(params, '', main)
  if (compare) writeLocation(params, 'c', compare)
  return `${origin}/?${params.toString()}`
}

function writeLocation(params: URLSearchParams, prefix: Prefix, loc: Location) {
  params.set(`${prefix}lat`, loc.lat.toFixed(2))
  params.set(`${prefix}lon`, loc.lon.toFixed(2))
  if (loc.cityName) params.set(`${prefix}name`, loc.cityName)
  if (loc.country) params.set(`${prefix}country`, loc.country)
}

/**
 * Reads a share link's query string; `null` unless the main lat/lon are valid. An invalid
 * or partial comparison city is dropped without affecting the main one.
 */
export function parseShareParams(search: string): SharedView | null {
  const params = new URLSearchParams(search)
  const main = readLocation(params, '')
  if (!main) return null
  const compare = readLocation(params, 'c')
  return compare ? { main, compare } : { main }
}

function readLocation(params: URLSearchParams, prefix: Prefix): SharedLocation | null {
  const latRaw = params.get(`${prefix}lat`)
  const lonRaw = params.get(`${prefix}lon`)
  if (!latRaw || !lonRaw) return null
  const lat = Number(latRaw)
  const lon = Number(lonRaw)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  const cityName = cleanText(params.get(`${prefix}name`))
  const country = cleanText(params.get(`${prefix}country`))
  return { lat, lon, ...(cityName && { cityName }), ...(country && { country }) }
}

function cleanText(value: string | null): string | undefined {
  return value?.trim().slice(0, 100) || undefined
}

/** The same URL without share parameters (other query params and the hash are kept). */
export function stripShareParams(href: string): string {
  const url = new URL(href)
  PREFIXES.forEach((prefix) => FIELDS.forEach((f) => url.searchParams.delete(`${prefix}${f}`)))
  return url.pathname + url.search + url.hash
}
