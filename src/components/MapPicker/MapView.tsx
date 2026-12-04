import { useEffect, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { reverseGeocode } from '@/utils/geocoding'
import { formatCoords } from '@/utils/location'
import type { Coordinates, Location } from '@/types'
import { CoordinateInputs } from './CoordinateInputs'
import type { Picked } from './types'

const FALLBACK_CENTER: Coordinates = { lat: 50, lon: 10 }
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

interface Props {
  center: Coordinates | null
  onSelect: (location: Location) => void
}

/** Leaflet map (lazy chunk): click or type coordinates, then confirm. */
export default function MapView({ center, onSelect }: Props) {
  const [picked, setPicked] = useState<Picked | null>(null)
  const [busy, setBusy] = useState(false)
  const start = center ?? FALLBACK_CENTER

  async function confirm() {
    if (!picked) return
    const lat = round4(picked.lat)
    const lon = round4(picked.lon)
    setBusy(true)
    // Offline or proxy failure: still usable, just named by coordinates
    const location = await reverseGeocode(lat, lon).catch(() => ({
      lat,
      lon,
      cityName: formatCoords(lat, lon),
      country: '',
    }))
    setBusy(false)
    onSelect(location)
  }

  return (
    <div className="space-y-3">
      <MapContainer
        center={[start.lat, start.lon]}
        zoom={center ? 6 : 4}
        className="h-80 w-full rounded-lg"
        worldCopyJump
      >
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} crossOrigin="anonymous" />
        <ClickToPick onPick={setPicked} />
        {picked && <PanTo picked={picked} />}
        {picked && (
          <CircleMarker
            center={[picked.lat, picked.lon]}
            radius={8}
            pathOptions={{ color: '#b45309', fillColor: '#f59e0b', fillOpacity: 0.8, weight: 2 }}
          />
        )}
      </MapContainer>
      <p className="text-sm text-gray-600 dark:text-slate-400">
        Click the map or enter coordinates.
      </p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <CoordinateInputs picked={picked} onChange={setPicked} />
        <button
          type="button"
          onClick={() => void confirm()}
          disabled={!picked || busy}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Looking up…' : 'Use this location'}
        </button>
      </div>
    </div>
  )
}

function ClickToPick({ onPick }: { onPick: (p: Picked) => void }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng.wrap() // keep longitude in −180…180 after panning around
      onPick({ lat, lon: lng })
    },
  })
  return null
}

/** Pans to points typed into the inputs (clicks are already where the user is looking). */
function PanTo({ picked }: { picked: Picked }) {
  const map = useMap()
  useEffect(() => {
    if (picked.pan) map.panTo([picked.lat, picked.lon])
  }, [map, picked])
  return null
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000
}
