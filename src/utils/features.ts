/**
 * User-toggleable features. Each roadmap phase appends its entry here; the settings menu
 * lists exactly these, so a checkbox never appears before its feature exists.
 */
export const FEATURES = [
  { key: 'twilight', label: 'Twilight bands', defaultOn: true },
  { key: 'mirrorHover', label: 'Same-daylight day on hover', defaultOn: true },
  { key: 'favorites', label: 'Favorite places', defaultOn: true },
  { key: 'compare', label: 'Compare with another city', defaultOn: false },
  { key: 'mapPicker', label: 'Choose location from map', defaultOn: true },
  { key: 'share', label: 'Share button', defaultOn: true },
  { key: 'stats', label: 'Year at a glance', defaultOn: true },
  { key: 'seasonMarkers', label: 'Solstice & equinox markers', defaultOn: true },
  {
    key: 'notifications',
    label: 'Sunrise & sunset notifications',
    defaultOn: false,
    hint: 'While Daylight is open (a tab or the installed app).',
  },
] as const satisfies ReadonlyArray<{
  key: string
  label: string
  defaultOn: boolean
  hint?: string
}>

export type FeatureKey = (typeof FEATURES)[number]['key']
export type FeatureFlags = Record<FeatureKey, boolean>

/** Default on/off state for every known feature. */
export function defaultFeatureFlags(): FeatureFlags {
  return Object.fromEntries(FEATURES.map((f) => [f.key, f.defaultOn])) as FeatureFlags
}

/**
 * Overlays persisted flags onto the defaults. Unknown keys and non-boolean values are
 * dropped, so flags added in later versions fall back to their defaults.
 */
export function mergeFeatureFlags(stored: unknown): FeatureFlags {
  const flags = defaultFeatureFlags()
  if (typeof stored !== 'object' || stored === null) return flags
  for (const { key } of FEATURES) {
    const value = (stored as Record<string, unknown>)[key]
    if (typeof value === 'boolean') flags[key] = value
  }
  return flags
}
