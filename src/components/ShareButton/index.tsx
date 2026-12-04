import { useEffect, useState } from 'react'
import { buildShareUrl } from '@/utils/share'
import { formatDuration } from '@/utils/daylight'
import { getPolarState, POLAR_LABEL } from '@/utils/polar'
import { useCompareStore } from '@/store/compareStore'
import { useFeature } from '@/store/settingsStore'
import type { Location } from '@/types'

type Status = 'idle' | 'copied' | 'failed'

interface Props {
  location: Location
  /** Today's daylight, used in the native share text. */
  durationMinutes: number
}

/**
 * Shares a link to this place (plus the comparison city while one is shown): native share
 * sheet where available, else copy to clipboard.
 */
export function ShareButton({ location, durationMinutes }: Props) {
  const [status, setStatus] = useState<Status>('idle')
  const [url, setUrl] = useState('')
  const compareOn = useFeature('compare')
  const storedCompare = useCompareStore((s) => s.compareLocation)
  const compare = compareOn ? storedCompare : null

  useEffect(() => {
    if (status === 'idle') return
    const timer = setTimeout(() => setStatus('idle'), status === 'copied' ? 2500 : 8000)
    return () => clearTimeout(timer)
  }, [status])

  async function share() {
    const link = buildShareUrl(window.location.origin, location, compare)
    setUrl(link)
    const polar = getPolarState(durationMinutes)
    const base = polar
      ? `${POLAR_LABEL[polar]} in ${location.cityName} today`
      : `Daylight in ${location.cityName} today: ${formatDuration(durationMinutes)}`
    const text = compare ? `${base} · compared with ${compare.cityName}` : base
    if (navigator.share) {
      try {
        await navigator.share({ title: `Daylight – ${location.cityName}`, text, url: link })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(link)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => void share()}
        aria-label={`Share ${location.cityName}`}
        title={`Share ${location.cityName}`}
        className="rounded-md p-1 text-gray-500 transition-colors hover:bg-amber-50 hover:text-amber-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-amber-400"
      >
        <ShareIcon />
      </button>
      <span role="status" className="ml-1 text-xs font-normal text-gray-600 dark:text-slate-300">
        {status === 'copied' && 'Link copied'}
        {status === 'failed' && (
          <>
            Copy this link: <span className="select-all break-all">{url}</span>
          </>
        )}
      </span>
    </span>
  )
}

function ShareIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  )
}
