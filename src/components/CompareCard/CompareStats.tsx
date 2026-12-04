import { formatDuration, formatDurationDiff } from '@/utils/daylight'
import { getPolarState } from '@/utils/polar'
import { PolarNotice } from '@/components/ui/PolarNotice'
import { SunTime } from '@/components/ui/SunTime'
import type { DaylightToday, Location } from '@/types'

interface Props {
  main: Location
  mainToday: DaylightToday
  compare: Location
  compareToday: DaylightToday | undefined
  onClear: () => void
  onSwap: () => void
}

const SMALL_BUTTON =
  'rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:bg-slate-800'

/** Comparison city's sunrise, sunset, duration and difference vs the main city. */
export function CompareStats({ main, mainToday, compare, compareToday, onClear, onSwap }: Props) {
  const polar = compareToday ? getPolarState(compareToday.durationMinutes) : null
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white">
          <span
            aria-hidden="true"
            className="inline-block h-0.5 w-4 rounded bg-teal-700 dark:bg-teal-400"
          />
          {compare.cityName}
          {compare.country && (
            <span className="text-sm font-normal text-gray-500 dark:text-slate-400">
              {compare.country}
            </span>
          )}
        </h2>
        <div className="flex gap-2">
          <button type="button" onClick={onSwap} className={SMALL_BUTTON}>
            Swap
          </button>
          <button type="button" onClick={onClear} className={SMALL_BUTTON}>
            Change
          </button>
        </div>
      </header>
      {compareToday && polar && (
        <PolarNotice state={polar} date={compareToday.date} lat={compare.lat} />
      )}
      {compareToday ? (
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          <Stat label="Sunrise">
            <SunTime iso={compareToday.sunrise} polar={polar !== null} />
          </Stat>
          <Stat label="Sunset">
            <SunTime iso={compareToday.sunset} polar={polar !== null} />
          </Stat>
          <Stat label="Duration">{formatDuration(compareToday.durationMinutes)}</Stat>
          <Stat label={`vs ${main.cityName}`}>
            {formatDurationDiff(compareToday.durationMinutes - mainToday.durationMinutes)}
          </Stat>
        </dl>
      ) : (
        <p role="status" className="mt-4 text-sm text-gray-500 dark:text-slate-400">
          Loading…
        </p>
      )}
    </>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums text-gray-900 dark:text-white">
        {children}
      </dd>
    </div>
  )
}
