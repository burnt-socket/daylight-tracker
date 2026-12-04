import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { yearStats } from '@/utils/stats'
import type { ExtremeDay } from '@/utils/stats'
import { formatDuration } from '@/utils/daylight'
import { formatDateEu, formatDateRangeEu, formatDaysUntil } from '@/utils/format'
import { POLAR_LABEL } from '@/utils/polar'

interface Props {
  lat: number
  /** Location-local ISO date for "today". */
  today: string
}

/** Year at a glance: longest/shortest day, next equinox and yearly swing. */
export function StatsPanel({ lat, today }: Props) {
  const stats = useMemo(() => yearStats(today, lat), [today, lat])
  if (!stats) return null
  const { longest, shortest, nextEquinox, swingMinutes } = stats
  return (
    <section
      aria-label="Year at a glance"
      className="animate-fade-in rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/5"
    >
      <h2 className="mb-4 text-base font-semibold text-gray-900 dark:text-white">
        Year at a Glance
      </h2>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        <ExtremeTile label="Longest day" day={longest} />
        <ExtremeTile label="Shortest day" day={shortest} />
        <Tile
          label="Next equinox"
          value={formatDateEu(nextEquinox.date)}
          detail={formatDaysUntil(nextEquinox.daysUntil)}
        />
        <Tile
          label="Yearly swing"
          value={formatDuration(swingMinutes)}
          detail="between shortest and longest"
        />
      </dl>
    </section>
  )
}

function ExtremeTile({ label, day }: { label: string; day: ExtremeDay }) {
  const { polar, event, minutes } = day
  if (polar) {
    return (
      <Tile
        label={label}
        value={formatDuration(minutes)}
        detail={
          <>
            <span className="block">{POLAR_LABEL[polar.state]}</span>
            <span className="block whitespace-nowrap">
              {formatDateRangeEu(polar.from, polar.to)}
            </span>
            <span className="block">
              {polar.days} days · {formatDaysUntil(polar.startsIn < 0 ? -1 : polar.startsIn)}
            </span>
          </>
        }
      />
    )
  }
  return (
    <Tile
      label={label}
      value={formatDuration(minutes)}
      detail={`${formatDateEu(event.date)} · ${formatDaysUntil(event.daysUntil)}`}
    />
  )
}

function Tile({ label, value, detail }: { label: string; value: string; detail: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1">
        <span className="block text-lg font-semibold leading-tight tabular-nums text-gray-900 dark:text-white">
          {value}
        </span>
        <span className="mt-0.5 block text-xs text-gray-600 dark:text-slate-400">{detail}</span>
      </dd>
    </div>
  )
}
