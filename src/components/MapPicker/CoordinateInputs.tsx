import { useEffect, useId, useState } from 'react'
import type { Picked } from './types'

interface Props {
  picked: Picked | null
  onChange: (picked: Picked) => void
}

const INPUT_CLASS =
  'w-28 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm tabular-nums text-gray-900 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white'

/** Keyboard-friendly latitude/longitude fields, kept in sync with map clicks. */
export function CoordinateInputs({ picked, onChange }: Props) {
  const id = useId()
  const [lat, setLat] = useState('')
  const [lon, setLon] = useState('')

  // Map clicks overwrite the fields; typed values only flow out when both are valid
  useEffect(() => {
    if (picked && !picked.pan) {
      setLat(picked.lat.toFixed(4))
      setLon(picked.lon.toFixed(4))
    }
  }, [picked])

  function update(nextLat: string, nextLon: string) {
    setLat(nextLat)
    setLon(nextLon)
    const la = Number(nextLat)
    const lo = Number(nextLon)
    const valid = nextLat !== '' && nextLon !== '' && Math.abs(la) <= 90 && Math.abs(lo) <= 180
    if (valid) onChange({ lat: la, lon: lo, pan: true })
  }

  return (
    <div className="flex gap-3">
      <div>
        <label
          htmlFor={`${id}-lat`}
          className="block text-xs font-medium text-gray-600 dark:text-slate-400"
        >
          Latitude
        </label>
        <input
          id={`${id}-lat`}
          type="number"
          inputMode="decimal"
          min={-90}
          max={90}
          step={0.01}
          value={lat}
          onChange={(e) => update(e.target.value, lon)}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label
          htmlFor={`${id}-lon`}
          className="block text-xs font-medium text-gray-600 dark:text-slate-400"
        >
          Longitude
        </label>
        <input
          id={`${id}-lon`}
          type="number"
          inputMode="decimal"
          min={-180}
          max={180}
          step={0.01}
          value={lon}
          onChange={(e) => update(lat, e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
    </div>
  )
}
