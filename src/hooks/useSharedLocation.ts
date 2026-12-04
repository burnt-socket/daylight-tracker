import { useEffect } from 'react'
import { parseShareParams, stripShareParams } from '@/utils/share'
import type { SharedLocation } from '@/utils/share'
import { formatCoords } from '@/utils/location'
import { reverseGeocode } from '@/utils/geocoding'
import { useCompareStore } from '@/store/compareStore'
import { useSettingsStore } from '@/store/settingsStore'
import type { Location } from '@/types'

/**
 * On first load, applies a share link: the main city, plus the comparison city if present
 * (which also switches the compare feature on, so the shared view looks the same). Params
 * are then stripped so a reload doesn't override later choices.
 */
export function useSharedLocation(setLocation: (location: Location) => void) {
  useEffect(() => {
    const { href, pathname, search, hash } = window.location
    const cleaned = stripShareParams(href)
    // Strip share params even when invalid, so a broken link doesn't linger in the address bar
    if (cleaned !== pathname + search + hash) window.history.replaceState(null, '', cleaned)
    const shared = parseShareParams(search)
    if (!shared) return
    applyShared(shared.main, setLocation)
    if (shared.compare) {
      useSettingsStore.getState().setFeature('compare', true)
      applyShared(shared.compare, useCompareStore.getState().setCompareLocation)
    }
  }, [setLocation])
}

/**
 * Sets the place at once (named by coordinates when the link has no name, so geolocation
 * can't win a race) and renames it once reverse geocoding answers.
 */
function applyShared(shared: SharedLocation, set: (location: Location) => void) {
  const { lat, lon } = shared
  set({
    lat,
    lon,
    cityName: shared.cityName ?? formatCoords(lat, lon),
    country: shared.country ?? '',
  })
  if (!shared.cityName) {
    reverseGeocode(lat, lon)
      .then(set)
      .catch(() => {}) // keep the coordinate name
  }
}
