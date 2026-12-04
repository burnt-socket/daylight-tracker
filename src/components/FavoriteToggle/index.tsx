import { useFavoritesStore } from '@/store/favoritesStore'
import { isFavorite, MAX_FAVORITES } from '@/utils/location'
import { StarIcon } from '@/components/ui/StarIcon'
import type { Location } from '@/types'

/** Star button that adds/removes a place from favorites. */
export function FavoriteToggle({ location }: { location: Location }) {
  const { favorites, add, remove } = useFavoritesStore()
  const saved = isFavorite(favorites, location)
  const full = !saved && favorites.length >= MAX_FAVORITES
  const label = saved
    ? `Remove ${location.cityName} from favorites`
    : full
      ? `Favorites full (max ${MAX_FAVORITES})`
      : `Add ${location.cityName} to favorites`

  return (
    <button
      type="button"
      onClick={() => (saved ? remove(location) : add(location))}
      disabled={full}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className="rounded-md p-1 text-amber-500 transition-colors hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-amber-400 dark:hover:bg-slate-800"
    >
      <StarIcon filled={saved} size={18} />
    </button>
  )
}
