import { TWILIGHT_BANDS } from './chartTheme'
import type { ChartTheme } from './chartTheme'

/** Swatch legend for the daylight area and the three twilight bands. */
export function TwilightLegend({ theme }: { theme: ChartTheme }) {
  const items = [
    { label: 'Daylight', color: theme.daylight, opacity: theme.daylightOpacity },
    ...TWILIGHT_BANDS.map((b, i) => ({ label: b.label, ...theme.twilight[i]! })),
  ]
  return (
    <ul
      aria-label="Chart legend"
      className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-slate-400"
    >
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: item.color, opacity: item.opacity }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  )
}
