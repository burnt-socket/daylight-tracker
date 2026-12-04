import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useFavoritesStore } from '@/store/favoritesStore'
import { useDismiss } from '@/hooks/useDismiss'
import { locationKey } from '@/utils/location'
import { ICON_BUTTON_CLASS } from '@/components/ui/iconButton'
import { StarIcon } from '@/components/ui/StarIcon'
import type { Location } from '@/types'

interface Props {
  onSelect: (location: Location) => void
}

/** Header button opening the list of saved places. */
export function FavoritesMenu({ onSelect }: Props) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  const close = useCallback((reason: 'escape' | 'outside') => {
    setOpen(false)
    if (reason === 'escape') buttonRef.current?.focus()
  }, [])
  useDismiss(containerRef, open, close)

  useEffect(() => {
    if (open) panelRef.current?.querySelector('button')?.focus()
  }, [open])

  function select(location: Location) {
    onSelect(location)
    setOpen(false)
    buttonRef.current?.focus()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Favorite places"
        aria-expanded={open}
        aria-controls={panelId}
        className={ICON_BUTTON_CLASS}
      >
        <StarIcon />
      </button>
      {open && <FavoritesPanel id={panelId} panelRef={panelRef} onSelect={select} />}
    </div>
  )
}

interface PanelProps {
  id: string
  panelRef: React.RefObject<HTMLDivElement | null>
  onSelect: (location: Location) => void
}

function FavoritesPanel({ id, panelRef, onSelect }: PanelProps) {
  const { favorites, remove } = useFavoritesStore()
  // Removing the focused row would drop focus to <body>; move it to the first remaining button
  const removeAndRefocus = (location: Location) => {
    remove(location)
    requestAnimationFrame(() => panelRef.current?.querySelector('button')?.focus())
  }
  return (
    <div
      id={id}
      ref={panelRef}
      className="animate-fade-in absolute right-0 z-20 mt-1 w-64 rounded-lg border border-gray-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-800"
    >
      <h2 className="px-1.5 pb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
        Favorites
      </h2>
      {favorites.length === 0 ? (
        <p className="px-1.5 pb-1 text-sm text-gray-500 dark:text-slate-400">
          No favorites yet. Use the star next to a city name to save it.
        </p>
      ) : (
        <ul>
          {favorites.map((f) => (
            <FavoriteRow
              key={locationKey(f)}
              place={f}
              onSelect={onSelect}
              onRemove={removeAndRefocus}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

interface RowProps {
  place: Location
  onSelect: (location: Location) => void
  onRemove: (location: Location) => void
}

function FavoriteRow({ place, onSelect, onRemove }: RowProps) {
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onSelect(place)}
        className="min-w-0 flex-1 truncate rounded-md px-1.5 py-1.5 text-left text-sm hover:bg-amber-50 dark:hover:bg-slate-700"
      >
        <span className="font-medium text-gray-900 dark:text-white">{place.cityName}</span>
        {place.country && (
          <span className="ml-1.5 text-gray-500 dark:text-slate-400">{place.country}</span>
        )}
      </button>
      <button
        type="button"
        onClick={() => onRemove(place)}
        aria-label={`Remove ${place.cityName} from favorites`}
        className="rounded-md px-2 py-1.5 text-gray-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-rose-400"
      >
        <span aria-hidden="true">×</span>
      </button>
    </li>
  )
}
