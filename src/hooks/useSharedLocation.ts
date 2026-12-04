import { useEffect } from 'react'
import { parseShareParams, stripShareParams } from '@/utils/share'
import { formatCoords } from '@/utils/location'
import { reverseGeocode } from '@/utils/geocoding'
import type { Location } from '@/types'

/**
 * On first load, applies a share link (`?lat=…&lon=…[&name=…]`) as the main location, then
 * removes the params so a reload doesn't override later choices. Without a name the place
 * is set immediately (named by coordinates, so geolocation can't win a race) and renamed
 * once reverse geocoding answers.
 */
export function useSharedLocation(setLocation: (location: Location) => void) {
  useEffect(() => {
    const { href, pathname, search, hash } = window.location
    const cleaned = stripShareParams(href)
    // Strip share params even when invalid, so a broken link doesn't linger in the address bar
    if (cleaned !== pathname + search + hash) window.history.replaceState(null, '', cleaned)
    const shared = parseShareParams(search)
    if (!shared) return
    const { lat, lon } = shared
    setLocation({
      lat,
      lon,
      cityName: shared.cityName ?? formatCoords(lat, lon),
      country: shared.country ?? '',
    })
    if (!shared.cityName) {
      reverseGeocode(lat, lon)
        .then(setLocation)
        .catch(() => {}) // keep the coordinate name
    }
  }, [setLocation])
}
