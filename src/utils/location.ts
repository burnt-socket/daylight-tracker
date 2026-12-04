import type { Coordinates, Location } from '@/types'

export const MAX_FAVORITES = 10

/** Stable identity for a place: lat/lon rounded to 2 decimals (~1 km), `-0` normalised. */
export function locationKey({ lat, lon }: Coordinates): string {
  const round = (n: number) => (Math.round(n * 100) / 100 || 0).toFixed(2)
  return `${round(lat)},${round(lon)}`
}

export function isFavorite(favorites: Location[], loc: Coordinates): boolean {
  const key = locationKey(loc)
  return favorites.some((f) => locationKey(f) === key)
}

/** Appends `loc` unless it is already there or the list is full. */
export function addFavorite(favorites: Location[], loc: Location): Location[] {
  if (favorites.length >= MAX_FAVORITES || isFavorite(favorites, loc)) return favorites
  return [...favorites, loc]
}

export function removeFavorite(favorites: Location[], loc: Coordinates): Location[] {
  const key = locationKey(loc)
  return favorites.filter((f) => locationKey(f) !== key)
}
