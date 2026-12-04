import { useEffect } from 'react'
import { nextSunEvent, STALE_AFTER_MS, sunNotification } from '@/utils/notify'
import { notificationPermission, showNotification } from '@/utils/browserNotify'
import type { Location } from '@/types'

/** Re-plan at least this often, so clock changes and long sleeps can't derail the timer. */
const MAX_WAIT_MS = 6 * 3600_000

/**
 * While the app is open, notifies at the main location's next sunrise and sunset.
 * Browsers can't schedule notifications for a closed page without a push server.
 */
export function useSunNotifications(
  location: Location | null,
  offsetSeconds: number | undefined,
  enabled: boolean
) {
  const lat = location?.lat
  const lon = location?.lon
  const cityName = location?.cityName
  useEffect(() => {
    if (!enabled || lat === undefined || lon === undefined || offsetSeconds === undefined) return
    const name = cityName ?? ''
    let timer: ReturnType<typeof setTimeout> | undefined

    const schedule = () => {
      clearTimeout(timer)
      if (notificationPermission() !== 'granted') return
      const next = nextSunEvent(Date.now(), lat, lon, offsetSeconds)
      if (!next) {
        timer = setTimeout(schedule, MAX_WAIT_MS) // polar night / midnight sun: check later
        return
      }
      const due = next.at.getTime()
      timer = setTimeout(
        () => {
          const late = Date.now() - due
          if (late >= 0 && late < STALE_AFTER_MS) {
            const { title, body, tag } = sunNotification(next, name, offsetSeconds)
            void showNotification(title, { body, tag })
          }
          schedule()
        },
        Math.min(Math.max(due - Date.now(), 0), MAX_WAIT_MS)
      )
    }

    schedule()
    const onVisible = () => {
      if (document.visibilityState === 'visible') schedule()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled, lat, lon, cityName, offsetSeconds])
}
