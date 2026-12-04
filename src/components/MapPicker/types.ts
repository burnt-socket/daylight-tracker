import type { Coordinates } from '@/types'

/** A picked point; `pan` is set when it came from the inputs and the map should follow. */
export interface Picked extends Coordinates {
  pan?: boolean
}
