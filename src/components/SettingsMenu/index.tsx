import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useSettingsStore } from '@/store/settingsStore'
import { useDismiss } from '@/hooks/useDismiss'
import { FEATURES } from '@/utils/features'
import type { FeatureKey } from '@/utils/features'
import { notificationPermission, requestNotificationPermission } from '@/utils/browserNotify'
import type { NotifyPermission } from '@/utils/browserNotify'
import { ICON_BUTTON_CLASS } from '@/components/ui/iconButton'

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
        className={ICON_BUTTON_CLASS}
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
  return (
    <div
      id={id}
      className="animate-fade-in absolute right-0 z-20 mt-1 w-72 rounded-lg border border-gray-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-800"
    >
      <fieldset ref={panelRef}>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Features
        </legend>
        {FEATURES.map((f) =>
          f.key === 'notifications' ? (
            <NotificationsCheckbox key={f.key} label={f.label} hint={f.hint} />
          ) : (
            <FeatureCheckbox key={f.key} featureKey={f.key} label={f.label} />
          )
        )}
      </fieldset>
    </div>
  )
}

const ROW_CLASS =
  'flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm text-gray-800 hover:bg-amber-50 dark:text-slate-200 dark:hover:bg-slate-700'

function FeatureCheckbox({ featureKey, label }: { featureKey: FeatureKey; label: string }) {
  const checked = useSettingsStore((s) => s.features[featureKey])
  const setFeature = useSettingsStore((s) => s.setFeature)
  return (
    <label className={ROW_CLASS}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => setFeature(featureKey, e.target.checked)}
        className="h-4 w-4 accent-amber-500"
      />
      {label}
    </label>
  )
}

/** Turning notifications on asks the browser for permission; off if it's refused. */
function NotificationsCheckbox({ label, hint }: { label: string; hint: string }) {
  const enabled = useSettingsStore((s) => s.features.notifications)
  const setFeature = useSettingsStore((s) => s.setFeature)
  const [permission, setPermission] = useState<NotifyPermission>(notificationPermission)
  const hintId = useId()

  async function toggle(on: boolean) {
    if (!on) return setFeature('notifications', false)
    const result = await requestNotificationPermission()
    setPermission(result)
    setFeature('notifications', result === 'granted')
  }

  const note =
    permission === 'unsupported'
      ? 'Not supported in this browser.'
      : permission === 'denied'
        ? 'Blocked — allow notifications for this site in your browser settings.'
        : hint
  return (
    <div>
      <label className={ROW_CLASS}>
        <input
          type="checkbox"
          checked={enabled && permission === 'granted'}
          disabled={permission === 'unsupported'}
          onChange={(e) => void toggle(e.target.checked)}
          aria-describedby={hintId}
          className="h-4 w-4 accent-amber-500 disabled:opacity-50"
        />
        {label}
      </label>
      <p id={hintId} className="-mt-0.5 pb-1 pl-8 pr-1.5 text-xs text-gray-500 dark:text-slate-400">
        {note}
      </p>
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
