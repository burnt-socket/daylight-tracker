import { eventTimesUtc, SUN_ALTITUDE } from '@/utils/solar'
import { formatClockAtOffset } from '@/utils/format'

interface Props {
  date: string
  lat: number
  lon: number
  utcOffsetSeconds: number
}

/** Civil dawn and dusk in the location's local time; `—` when they don't occur. */
export function TwilightTimes({ date, lat, lon, utcOffsetSeconds }: Props) {
  const { rise, set } = eventTimesUtc(date, lat, lon, SUN_ALTITUDE.civil)
  return (
    <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-1 border-t border-gray-100 pt-4 text-sm dark:border-slate-800">
      <TimeItem label="Civil dawn" value={formatClockAtOffset(rise, utcOffsetSeconds)} />
      <TimeItem label="Civil dusk" value={formatClockAtOffset(set, utcOffsetSeconds)} />
    </dl>
  )
}

function TimeItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-gray-500 dark:text-slate-400">{label}</dt>
      <dd className="font-semibold tabular-nums text-gray-900 dark:text-white">{value}</dd>
    </div>
  )
}
