import { formatDateEu } from '@/utils/format'
import { formatDuration, formatDurationDiff } from '@/utils/daylight'
import type { ChartPoint } from '@/utils/chartData'
import type { ChartTheme } from './chartTheme'

interface Props {
  point: ChartPoint
  /** True while the user hovers/keys through the chart; otherwise `point` is today. */
  hovering: boolean
  theme: ChartTheme
  /** Row with the same day length on the other side of the solstice. */
  mirror?: ChartPoint
  mainName: string
  compareName?: string
}

/**
 * Details for the hovered (or today's) date, shown under the chart instead of a floating
 * tooltip so the curve is never covered.
 */
export function ChartReadout({ point, hovering, theme, mirror, mainName, compareName }: Props) {
  const compareMin = compareName ? point.compareMin : undefined
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="mt-3 space-y-1 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-slate-800/60 dark:text-slate-400"
    >
      <Line>
        <span className="font-semibold text-gray-900 dark:text-white">
          {hovering ? '' : 'Today '}
          {formatDateEu(point.date)}
        </span>
        <Value label="Daylight" minutes={point.daylightMin} />
      </Line>
      {point.twilight && (
        <Line>
          <span>With twilight:</span>
          <Value label="civil" minutes={point.twilight.civilMin} />
          <Value label="nautical" minutes={point.twilight.nauticalMin} />
          <Value label="astronomical" minutes={point.twilight.astronomicalMin} />
        </Line>
      )}
      {(compareMin !== undefined || mirror) && (
        <Line>
          {compareMin !== undefined && (
            <span>
              <span style={{ color: theme.compare }}>{compareName}</span>{' '}
              <Strong>{formatDuration(compareMin)}</Strong> (
              {formatDurationDiff(compareMin - point.daylightMin)} vs {mainName})
            </span>
          )}
          {mirror && (
            <span>
              <span style={{ color: theme.mirror }}>Same daylight</span>{' '}
              {mirror.date === point.date ? (
                <Strong>solstice</Strong>
              ) : (
                <>
                  <Strong>{formatDateEu(mirror.date)}</Strong> ({formatDuration(mirror.daylightMin)}
                  )
                </>
              )}
            </span>
          )}
        </Line>
      )}
    </div>
  )
}

function Line({ children }: { children: React.ReactNode }) {
  return <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">{children}</p>
}

function Value({ label, minutes }: { label: string; minutes: number }) {
  return (
    <span>
      {label} <Strong>{formatDuration(minutes)}</Strong>
    </span>
  )
}

function Strong({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-semibold tabular-nums text-gray-900 dark:text-white">{children}</span>
  )
}
