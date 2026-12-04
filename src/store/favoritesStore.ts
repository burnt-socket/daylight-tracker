import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addFavorite, removeFavorite } from '@/utils/location'
import type { Coordinates, Location } from '@/types'

interface FavoritesState {
  favorites: Location[]
  add: (loc: Location) => void
  remove: (loc: Coordinates) => void
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set) => ({
      favorites: [],
      add: (loc) => set((s) => ({ favorites: addFavorite(s.favorites, loc) })),
      remove: (loc) => set((s) => ({ favorites: removeFavorite(s.favorites, loc) })),
    }),
    { name: 'daylight-favorites' }
  )
)
