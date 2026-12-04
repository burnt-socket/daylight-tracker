import { useMemo, useRef, useState } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
  ResponsiveContainer,
} from 'recharts'
import { format, parseISO } from 'date-fns'
import { getSolsticesAndEquinoxes, getMonthStartTicks } from '@/utils/daylight'
import { addCompareSeries, buildChartPoints } from '@/utils/chartData'
import { getMirrorDate } from '@/utils/mirror'
import { formatDayMonthEu } from '@/utils/format'
import type { ChartPoint } from '@/utils/chartData'
import { useThemeStore } from '@/store/themeStore'
import { useFeature } from '@/store/settingsStore'
import type { DaylightDay } from '@/types'
import { chartTheme, TWILIGHT_BANDS } from './chartTheme'
import type { ChartTheme } from './chartTheme'
import { ChartReadout } from './ChartReadout'
import { ChartLegend } from './ChartLegend'

interface Props {
  data: DaylightDay[]
  /** Latitude of the location, needed for the twilight calculation. */
  lat: number
  mainName: string
  /** Second city drawn as a line on the same axes. */
  compare?: { name: string; data: DaylightDay[] }
}

export function DaylightChart({ data, lat, mainName, compare }: Props) {
  const isDark = useThemeStore((s) => s.theme) === 'dark'
  const showTwilight = useFeature('twilight')
  const showSeasonMarkers = useFeature('seasonMarkers')
  const showMirror = useFeature('mirrorHover')
  const theme = chartTheme(isDark)
  const compareData = compare?.data
  const chartData = useMemo(() => {
    const points = buildChartPoints(data, showTwilight ? lat : null)
    return compareData ? addCompareSeries(points, compareData) : points
  }, [data, lat, showTwilight, compareData])
  const monthTicks = useMemo(() => getMonthStartTicks(chartData.map((d) => d.date)), [chartData])
  const [hoveredDate, setHoveredDate] = useState<string | null>(null)
  // Touch browsers fire mouseleave right after a tap; keep the tapped day selected
  const pointerType = useRef<string>('mouse')
  const today = format(new Date(), 'yyyy-MM-dd')
  const hoveredPoint = hoveredDate ? chartData.find((d) => d.date === hoveredDate) : undefined
  const readoutPoint = hoveredPoint ?? chartData.find((d) => d.date === today) ?? chartData[0]
  // Line only while hovering; the readout names the mirror date for today too
  const mirror = showMirror ? findMirrorPoint(chartData, readoutPoint?.date ?? null) : undefined

  return (
    <section
      aria-label="Daylight hours throughout the year"
      className="animate-fade-in rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/5"
    >
      <h2 className="mb-5 text-base font-semibold text-gray-900 dark:text-white">
        Daylight This Year
      </h2>
      <div
        onPointerDown={(e) => (pointerType.current = e.pointerType)}
        onPointerMove={(e) => (pointerType.current = e.pointerType)}
      >
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart
            data={chartData}
            margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
            accessibilityLayer
            onMouseMove={(state) => setHoveredDate(state.activeLabel ?? null)}
            onMouseLeave={() => {
              if (pointerType.current !== 'touch') setHoveredDate(null)
            }}
            // Touch: a tap fires click, not mousemove (drag already moves the selection)
            onClick={(state) => setHoveredDate(state.activeLabel ?? null)}
          >
            <defs>
              <linearGradient id="daylightGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={theme.daylight} stopOpacity={theme.daylightOpacity} />
                <stop offset="95%" stopColor={theme.daylight} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: theme.axis }}
              ticks={monthTicks}
              interval={0}
              tickFormatter={(value: string) => format(parseISO(value), 'M')}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: theme.axis }}
              tickFormatter={(value: number) => `${value}h`}
              {...(showTwilight
                ? { domain: [0, 24], ticks: [0, 6, 12, 18, 24], allowDataOverflow: true }
                : {})}
            />
            {/* Tooltip kept for the cursor line and active dots; details go to the readout */}
            <Tooltip content={() => null} cursor={{ stroke: theme.axis, strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="hours"
              stackId="sky"
              stroke={theme.daylight}
              fill="url(#daylightGrad)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: theme.daylight, strokeWidth: 0 }}
              isAnimationActive={false}
            />
            {showTwilight && renderTwilightAreas(theme)}
            {compare && renderCompareLine(compare.name, theme)}
            {showSeasonMarkers && renderSeasonMarkers(chartData, theme)}
            {mirror && hoveredPoint && (
              <ReferenceLine
                x={mirror.date}
                stroke={theme.mirror}
                strokeDasharray="3 3"
                strokeWidth={1.5}
                label={{
                  value: formatDayMonthEu(mirror.date),
                  // Keep the label inside the plot near the right edge
                  position:
                    mirror.date > chartData[Math.floor(chartData.length * 0.85)]!.date
                      ? 'insideTopRight'
                      : 'insideTopLeft',
                  fontSize: 10,
                  fill: theme.mirror,
                }}
              />
            )}
            <ReferenceLine
              x={today}
              stroke={theme.today}
              strokeDasharray="4 2"
              strokeWidth={2}
              label={{
                value: 'Today',
                position: 'insideTopRight',
                fontSize: 10,
                fill: theme.today,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {readoutPoint && (
        <ChartReadout
          point={readoutPoint}
          hovering={hoveredPoint !== undefined}
          theme={theme}
          mirror={mirror}
          mainName={mainName}
          compareName={compare?.name}
        />
      )}
      {(showTwilight || compare) && (
        <ChartLegend
          theme={theme}
          mainLabel={compare ? mainName : 'Daylight'}
          compareLabel={compare?.name}
          twilight={showTwilight}
        />
      )}
    </section>
  )
}

/** Chart row with the same day length as the hovered date, if it's on the chart. */
function findMirrorPoint(chartData: ChartPoint[], hoveredDate: string | null) {
  const first = chartData[0]?.date
  const last = chartData[chartData.length - 1]?.date
  if (!hoveredDate || !first || !last) return undefined
  const mirrorDate = getMirrorDate(hoveredDate, first, last)
  return chartData.find((d) => d.date === mirrorDate)
}

/** Stacked twilight bands. A function, not a component: Recharts only sees direct children. */
function renderTwilightAreas(theme: ChartTheme) {
  return TWILIGHT_BANDS.map((band, i) => (
    <Area
      key={band.key}
      type="monotone"
      dataKey={band.key}
      name={band.label}
      stackId="sky"
      stroke="none"
      fill={theme.twilight[i]!.color}
      fillOpacity={theme.twilight[i]!.opacity}
      activeDot={false}
      isAnimationActive={false}
    />
  ))
}

/** Comparison city as an unfilled line, outside the twilight stack. */
function renderCompareLine(name: string, theme: ChartTheme) {
  return (
    <Area
      type="monotone"
      dataKey="compareHours"
      name={name}
      stroke={theme.compare}
      strokeWidth={2}
      fill="none"
      dot={false}
      activeDot={{ r: 4, fill: theme.compare, strokeWidth: 0 }}
      isAnimationActive={false}
    />
  )
}

/** Solstice/equinox dots that fall within the chart's date range. */
function renderSeasonMarkers(chartData: ChartPoint[], theme: ChartTheme) {
  const first = chartData[0]?.date
  const last = chartData[chartData.length - 1]?.date
  if (!first || !last) return null
  const year = new Date().getFullYear()
  const events = [year - 1, year, year + 1]
    .flatMap(getSolsticesAndEquinoxes)
    .filter((e) => e.date >= first && e.date <= last)
  return events.map((event) => {
    const point = chartData.find((d) => d.date === event.date)
    if (!point) return null
    const color = event.type === 'solstice' ? '#f97316' : '#10b981'
    const isJuneSolstice = event.type === 'solstice' && event.date.slice(5, 7) === '06'
    return (
      <ReferenceDot
        key={event.date}
        x={event.date}
        y={point.hours}
        r={3}
        fill={color}
        stroke={theme.dotStroke}
        strokeWidth={1.5}
        label={{
          value: event.label,
          position: isJuneSolstice ? 'bottom' : 'top',
          fontSize: 8,
          fill: color,
        }}
      />
    )
  })
}
