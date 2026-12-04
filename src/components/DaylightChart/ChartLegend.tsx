import { TWILIGHT_BANDS } from './chartTheme'
import type { ChartTheme } from './chartTheme'

interface LegendItem {
  label: string
  color: string
  opacity: number
  line?: boolean
}

interface Props {
  theme: ChartTheme
  mainLabel: string
  compareLabel?: string
  twilight: boolean
}

/** HTML legend: main daylight, optional compare line, optional twilight bands. */
export function ChartLegend({ theme, mainLabel, compareLabel, twilight }: Props) {
  const items: LegendItem[] = [
    { label: mainLabel, color: theme.daylight, opacity: theme.daylightOpacity },
  ]
  if (compareLabel)
    items.push({ label: compareLabel, color: theme.compare, opacity: 1, line: true })
  if (twilight) {
    TWILIGHT_BANDS.forEach((b, i) => items.push({ label: b.label, ...theme.twilight[i]! }))
  }
  return (
    <ul
      aria-label="Chart legend"
      className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-slate-400"
    >
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={
              item.line ? 'inline-block h-0.5 w-3.5 rounded' : 'inline-block h-2.5 w-2.5 rounded-sm'
            }
            style={{ backgroundColor: item.color, opacity: item.opacity }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  )
}
