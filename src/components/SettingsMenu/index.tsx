import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useSettingsStore } from '@/store/settingsStore'
import { useDismiss } from '@/hooks/useDismiss'
import { FEATURES } from '@/utils/features'

/** Gear button opening a popover with one checkbox per toggleable feature. */
export function SettingsMenu() {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLFieldSetElement>(null)
  const panelId = useId()

  const close = useCallback((reason: 'escape' | 'outside') => {
    setOpen(false)
    if (reason === 'escape') buttonRef.current?.focus()
  }, [])
  useDismiss(containerRef, open, close)

  useEffect(() => {
    if (open) panelRef.current?.querySelector('input')?.focus()
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={panelId}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-amber-400"
      >
        <GearIcon />
      </button>
      {open && <FeaturePanel id={panelId} panelRef={panelRef} />}
    </div>
  )
}

interface FeaturePanelProps {
  id: string
  panelRef: React.RefObject<HTMLFieldSetElement | null>
}

function FeaturePanel({ id, panelRef }: FeaturePanelProps) {
  const { features, setFeature } = useSettingsStore()
  return (
    <div
      id={id}
      className="animate-fade-in absolute right-0 z-20 mt-1 w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-800"
    >
      <fieldset ref={panelRef}>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Features
        </legend>
        {FEATURES.map((f) => (
          <label
            key={f.key}
            className="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm text-gray-800 hover:bg-amber-50 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <input
              type="checkbox"
              checked={features[f.key]}
              onChange={(e) => setFeature(f.key, e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
            {f.label}
          </label>
        ))}
      </fieldset>
    </div>
  )
}

function GearIcon() {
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
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}
