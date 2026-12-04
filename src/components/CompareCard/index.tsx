import { useFeature } from '@/store/settingsStore'
import { useFavoritesStore } from '@/store/favoritesStore'
import { locationKey } from '@/utils/location'
import { LocationSearch } from '@/components/LocationSearch'
import { MapPicker } from '@/components/MapPicker'
import type { DaylightToday, Location } from '@/types'
import { CompareStats } from './CompareStats'

interface Props {
  main: Location
  mainToday: DaylightToday
  compare: Location | null
  compareToday: DaylightToday | undefined
  onPick: (location: Location) => void
  onClear: () => void
  onSwap: () => void
}

const CARD =
  'animate-fade-in rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/5'

/** Second-city card: a picker while empty, otherwise today's figures vs the main city. */
export function CompareCard({
  main,
  mainToday,
  compare,
  compareToday,
  onPick,
  onClear,
  onSwap,
}: Props) {
  if (!compare) {
    return (
      <section aria-label="Compare with another city" className={CARD}>
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          Compare with another city
        </h2>
        <ComparePicker main={main} onPick={onPick} />
      </section>
    )
  }
  return (
    <section aria-label={`Comparison: ${compare.cityName}`} className={CARD}>
      <CompareStats
        main={main}
        mainToday={mainToday}
        compare={compare}
        compareToday={compareToday}
        onClear={onClear}
        onSwap={onSwap}
      />
    </section>
  )
}

function ComparePicker({ main, onPick }: { main: Location; onPick: (l: Location) => void }) {
  const showFavorites = useFeature('favorites')
  const showMapPicker = useFeature('mapPicker')
  const favorites = useFavoritesStore((s) => s.favorites)
  const others = showFavorites ? favorites.filter((f) => locationKey(f) !== locationKey(main)) : []
  return (
    <div className="mt-3 space-y-3">
      <LocationSearch
        onSelect={onPick}
        placeholder="Search a city to compare..."
        ariaLabel="Search for a city to compare"
        widthClass="w-full"
      />
      {showMapPicker && (
        <MapPicker onSelect={onPick} center={main} variant="text" label="Pick on map" />
      )}
      {others.length > 0 && (
        <ul aria-label="Compare with a favorite" className="flex flex-wrap gap-2">
          {others.map((f) => (
            <li key={locationKey(f)}>
              <button
                type="button"
                onClick={() => onPick(f)}
                className="rounded-full border border-gray-200 px-3 py-1 text-sm text-gray-700 hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:bg-slate-800"
              >
                {f.cityName}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
