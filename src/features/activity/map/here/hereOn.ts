import type { MapView } from '@/features/activity/map/mapView'
import { type Whereabout, whereabouts } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'

// Where the phone is, or was then in a way that goes again.
export const phoneOn = ({ again }: Pick<MapView, 'again'>): Whereabout => again?.here ?? whereabouts.now()

// The phone says where it points, and the map can turn with it.
export function isPointing(view: Pick<MapView, 'isLive' | 'again'>): boolean {
  const { heading, isOff } = phoneOn(view)
  return view.isLive && heading !== null && !isOff
}

// Where the dot goes: to the end of the line, and without one to where the phone says.
export const hereOn = (view: Pick<MapView, 'again' | 'unsure'>): Place | null =>
  view.unsure?.tail.at(-1) ?? phoneOn(view).place
