import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultFeatureFlags, mergeFeatureFlags } from '@/utils/features'
import type { FeatureFlags, FeatureKey } from '@/utils/features'

interface SettingsState {
  features: FeatureFlags
  setFeature: (key: FeatureKey, on: boolean) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      features: defaultFeatureFlags(),
      setFeature: (key, on) => set((s) => ({ features: { ...s.features, [key]: on } })),
    }),
    {
      name: 'daylight-settings',
      version: 1,
      // Re-merge on every load so newly added flags get their defaults
      merge: (persisted, current) => ({
        ...current,
        features: mergeFeatureFlags((persisted as { features?: unknown } | undefined)?.features),
      }),
    }
  )
)

/** Whether a single feature is switched on. */
export function useFeature(key: FeatureKey): boolean {
  return useSettingsStore((s) => s.features[key])
}
