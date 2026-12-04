/** Colours for the daylight chart in each theme. */
export function chartTheme(isDark: boolean) {
  return {
    axis: isDark ? '#475569' : '#9ca3af',
    tooltipBg: isDark ? '#1e293b' : '#ffffff',
    tooltipBorder: isDark ? '#334155' : '#e5e7eb',
    tooltipText: isDark ? '#e2e8f0' : '#374151',
    tooltipMuted: isDark ? '#94a3b8' : '#6b7280',
    dotStroke: isDark ? '#1e293b' : '#ffffff',
    daylight: '#f59e0b',
    daylightOpacity: isDark ? 0.45 : 0.7,
    today: '#6366f1',
    mirror: isDark ? '#c084fc' : '#9333ea',
    compare: isDark ? '#2dd4bf' : '#0f766e',
    /** Civil → nautical → astronomical: same hue, fading out towards full night. */
    twilight: isDark
      ? [
          { color: '#818cf8', opacity: 0.45 },
          { color: '#818cf8', opacity: 0.28 },
          { color: '#818cf8', opacity: 0.14 },
        ]
      : [
          { color: '#6366f1', opacity: 0.35 },
          { color: '#6366f1', opacity: 0.2 },
          { color: '#6366f1', opacity: 0.1 },
        ],
  }
}

export type ChartTheme = ReturnType<typeof chartTheme>

export const TWILIGHT_BANDS = [
  { key: 'civilBand', label: 'Civil twilight' },
  { key: 'nauticalBand', label: 'Nautical twilight' },
  { key: 'astronomicalBand', label: 'Astronomical twilight' },
] as const
