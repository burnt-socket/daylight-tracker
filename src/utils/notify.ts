import { eventTimesUtc, SUN_ALTITUDE } from './solar'
import { formatClockAtOffset } from './format'

export type SunEventType = 'sunrise' | 'sunset'

export interface SunEvent {
  type: SunEventType
  at: Date
  /** Location-local calendar date the event belongs to. */
  date: string
}

/** A notification fired this late (e.g. after the laptop slept) is skipped as stale. */
export const STALE_AFTER_MS = 10 * 60_000

const DAY_MS = 86_400_000

/** Location-local calendar date (`yyyy-MM-dd`) at a UTC instant. */
export function localDate(nowMs: number, offsetSeconds: number): string {
  return new Date(nowMs + offsetSeconds * 1000).toISOString().slice(0, 10)
}

/**
 * Next sunrise or sunset strictly after `nowMs`, from the local solar calculation. Looks a few
 * days ahead so polar-transition days (only one of the two events) still resolve; `null`
 * during polar night / midnight sun.
 */
export function nextSunEvent(
  nowMs: number,
  lat: number,
  lon: number,
  offsetSeconds: number
): SunEvent | null {
  const today = Date.parse(`${localDate(nowMs, offsetSeconds)}T00:00:00Z`)
  const events: SunEvent[] = []
  for (let d = -1; d <= 3; d++) {
    const date = new Date(today + d * DAY_MS).toISOString().slice(0, 10)
    const { rise, set } = eventTimesUtc(date, lat, lon, SUN_ALTITUDE.sunrise)
    if (rise) events.push({ type: 'sunrise', at: rise, date })
    if (set) events.push({ type: 'sunset', at: set, date })
  }
  const upcoming = events.filter((e) => e.at.getTime() > nowMs)
  upcoming.sort((a, b) => a.at.getTime() - b.at.getTime())
  return upcoming[0] ?? null
}

/** Title, body and de-duplication tag for a sunrise/sunset notification. */
export function sunNotification(event: SunEvent, cityName: string, offsetSeconds: number) {
  const time = formatClockAtOffset(event.at, offsetSeconds)
  const label = event.type === 'sunrise' ? 'Sunrise' : 'Sunset'
  return {
    title: `${label} in ${cityName}`,
    body:
      event.type === 'sunrise'
        ? `The sun rises at ${time}. Have a bright day!`
        : `The sun sets at ${time}.`,
    // Same tag from several open tabs → the OS shows one notification
    tag: `daylight-${event.type}-${event.date}`,
  }
}
