import { polarPeriodEnd, POLAR_LABEL } from '@/utils/polar'
import type { PolarState } from '@/utils/polar'
import { formatDateEu } from '@/utils/format'

interface Props {
  state: PolarState
  date: string
  lat: number
}

const STYLE: Record<PolarState, string> = {
  'polar-night': 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200',
  'midnight-sun': 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
}

/** "Polar night · sun returns 15.1.2027" pill for days without sunrise/sunset. */
export function PolarNotice({ state, date, lat }: Props) {
  const end = polarPeriodEnd(date, lat, state)
  const next = state === 'polar-night' ? 'sun returns' : 'first sunset'
  return (
    <p className={`mt-2 inline-block rounded-full px-3 py-1 text-sm ${STYLE[state]}`}>
      <strong className="font-semibold">{POLAR_LABEL[state]}</strong>
      {end && ` · ${next} ${formatDateEu(end)}`}
    </p>
  )
}
