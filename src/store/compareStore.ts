import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Location } from '@/types'

interface CompareState {
  compareLocation: Location | null
  setCompareLocation: (location: Location | null) => void
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set) => ({
      compareLocation: null,
      setCompareLocation: (compareLocation) => set({ compareLocation }),
    }),
    { name: 'daylight-compare' }
  )
)
