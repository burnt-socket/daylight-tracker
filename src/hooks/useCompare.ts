import { useCompareStore } from '@/store/compareStore'
import { useFeature } from '@/store/settingsStore'
import { useDaylightToday } from '@/hooks/useDaylightToday'
import { useDaylightYear } from '@/hooks/useDaylightYear'

/** Comparison city state + data; queries stay disabled while the feature is off. */
export function useCompare() {
  const enabled = useFeature('compare')
  const { compareLocation, setCompareLocation } = useCompareStore()
  const coords = enabled ? compareLocation : null
  const today = useDaylightToday(coords)
  const year = useDaylightYear(coords)
  return {
    enabled,
    location: enabled ? compareLocation : null,
    setLocation: setCompareLocation,
    today: today.data,
    year: year.data,
    isLoading: today.isLoading || year.isLoading,
  }
}
