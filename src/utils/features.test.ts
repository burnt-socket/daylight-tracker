import { describe, it, expect } from 'vitest'
import { FEATURES, defaultFeatureFlags, mergeFeatureFlags } from './features'

describe('defaultFeatureFlags', () => {
  it('has one entry per feature with its default', () => {
    const flags = defaultFeatureFlags()
    expect(Object.keys(flags)).toHaveLength(FEATURES.length)
    FEATURES.forEach((f) => expect(flags[f.key]).toBe(f.defaultOn))
  })

  it('returns a fresh object each call', () => {
    expect(defaultFeatureFlags()).not.toBe(defaultFeatureFlags())
  })
})

describe('mergeFeatureFlags', () => {
  it('returns defaults for missing or invalid stored state', () => {
    expect(mergeFeatureFlags(undefined)).toEqual(defaultFeatureFlags())
    expect(mergeFeatureFlags(null)).toEqual(defaultFeatureFlags())
    expect(mergeFeatureFlags('on')).toEqual(defaultFeatureFlags())
  })

  it('keeps stored boolean overrides', () => {
    expect(mergeFeatureFlags({ seasonMarkers: false }).seasonMarkers).toBe(false)
  })

  it('gives flags newer than the stored state their default', () => {
    const merged = mergeFeatureFlags({ seasonMarkers: false })
    expect(merged.seasonMarkers).toBe(false)
    expect(merged.twilight).toBe(true)
  })

  it('ignores non-boolean values', () => {
    expect(mergeFeatureFlags({ seasonMarkers: 'no' }).seasonMarkers).toBe(true)
  })

  it('drops unknown keys from older or newer versions', () => {
    expect(mergeFeatureFlags({ removedFeature: true })).toEqual(defaultFeatureFlags())
  })
})
