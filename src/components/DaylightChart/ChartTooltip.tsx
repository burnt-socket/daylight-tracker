import { formatDateEu } from '@/utils/format'
import { formatDuration, formatDurationDiff } from '@/utils/daylight'
import type { ChartPoint } from '@/utils/chartData'
import type { ChartTheme } from './chartTheme'

interface Props {
  active?: boolean
  payload?: Array<{ payload: ChartPoint }>
  theme: ChartTheme
  /** Row with the same day length on the other side of the solstice. */
  mirror?: ChartPoint
  mainName?: string
  compareName?: string
}

/** Tooltip showing daylight plus cumulative time with each twilight phase. */
export function ChartTooltip({ active, payload, theme, mirror, mainName, compareName }: Props) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  const rows: Array<[string, number]> = [['Daylight', point.daylightMin]]
  if (point.twilight) {
    rows.push(
      ['+ civil twilight', point.twilight.civilMin],
      ['+ nautical', point.twilight.nauticalMin],
      ['+ astronomical', point.twilight.astronomicalMin]
    )
  }
  return (
    <div
      className="rounded-lg px-3 py-2 text-xs shadow-md"
      style={{
        backgroundColor: theme.tooltipBg,
        border: `1px solid ${theme.tooltipBorder}`,
        color: theme.tooltipText,
      }}
    >
      <p className="mb-1 font-semibold">{formatDateEu(point.date)}</p>
      <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
        {rows.map(([label, minutes], i) => (
          <div key={label} className="contents">
            <dt style={i > 0 ? { color: theme.tooltipMuted } : undefined}>{label}</dt>
            <dd className="text-right tabular-nums">{formatDuration(minutes)}</dd>
          </div>
        ))}
      </dl>
      {compareName && point.compareMin !== undefined && (
        <p className="mt-1.5 border-t pt-1.5" style={{ borderColor: theme.tooltipBorder }}>
          <span style={{ color: theme.compare }}>{compareName} </span>
          <span className="font-semibold tabular-nums">{formatDuration(point.compareMin)}</span>
          <span className="tabular-nums" style={{ color: theme.tooltipMuted }}>
            {' '}
            ({formatDurationDiff(point.compareMin - point.daylightMin)} vs {mainName})
          </span>
        </p>
      )}
      {mirror && mirror.date !== point.date && (
        <p className="mt-1.5 border-t pt-1.5" style={{ borderColor: theme.tooltipBorder }}>
          <span style={{ color: theme.mirror }}>Same daylight </span>
          <span className="font-semibold">{formatDateEu(mirror.date)}</span>
          <span className="tabular-nums" style={{ color: theme.tooltipMuted }}>
            {' '}
            ({formatDuration(mirror.daylightMin)})
          </span>
        </p>
      )}
    </div>
  )
}
