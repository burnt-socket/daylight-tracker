import { lazy, Suspense, useRef, useState } from 'react'
import { ICON_BUTTON_CLASS } from '@/components/ui/iconButton'
import { useOnline } from '@/hooks/useOnline'
import type { Coordinates, Location } from '@/types'

// Leaflet + its CSS stay out of the main bundle until the dialog opens
const MapView = lazy(() => import('./MapView'))

interface Props {
  onSelect: (location: Location) => void
  /** Where the map starts; defaults to central Europe. */
  center: Coordinates | null
  /** `icon` for the header, `text` for inline use (compare card). */
  variant?: 'icon' | 'text'
  label?: string
}

/** Button that opens a modal map; clicking the map picks a location. */
export function MapPicker({
  onSelect,
  center,
  variant = 'icon',
  label = 'Choose location from map',
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  function show() {
    setOpen(true)
    dialogRef.current?.showModal()
  }
  function close() {
    dialogRef.current?.close()
  }
  function select(location: Location) {
    onSelect(location)
    close()
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={variant === 'icon' ? label : undefined}
        aria-haspopup="dialog"
        className={variant === 'icon' ? ICON_BUTTON_CLASS : TEXT_BUTTON_CLASS}
      >
        <MapIcon />
        {variant === 'text' && <span>{label}</span>}
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-label={label}
        className="m-auto w-[min(42rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/50 dark:bg-slate-900"
      >
        {open && <DialogBody label={label} center={center} onSelect={select} onCancel={close} />}
      </dialog>
    </>
  )
}

interface BodyProps {
  label: string
  center: Coordinates | null
  onSelect: (location: Location) => void
  onCancel: () => void
}

function DialogBody({ label, center, onSelect, onCancel }: BodyProps) {
  const online = useOnline()
  return (
    <div className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">{label}</h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close map"
          className="rounded-md px-2 py-1 text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      {online ? (
        <Suspense
          fallback={<div className="h-80 animate-pulse rounded-lg bg-gray-100 dark:bg-slate-800" />}
        >
          <MapView center={center} onSelect={onSelect} />
        </Suspense>
      ) : (
        <p
          role="status"
          className="rounded-lg bg-gray-50 p-6 text-sm text-gray-600 dark:bg-slate-800 dark:text-slate-300"
        >
          The map needs a connection. Search for a city instead.
        </p>
      )}
    </div>
  )
}

const TEXT_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:bg-slate-800'

function MapIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
      <line x1="8" y1="2" x2="8" y2="18" />
      <line x1="16" y1="6" x2="16" y2="22" />
    </svg>
  )
}
