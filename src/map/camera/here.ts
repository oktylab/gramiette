import type { MapView } from '@/map/mapView'
import { type Whereabout, whereabouts } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/line/line'

export const phoneOn = ({ again }: Pick<MapView, 'again'>): Whereabout => again?.here ?? whereabouts.now()

export function isPointing(view: Pick<MapView, 'isLive' | 'again'>): boolean {
  const { heading, isOff } = phoneOn(view)
  return view.isLive && heading !== null && !isOff
}

export const hereOn = (view: Pick<MapView, 'again' | 'unsure'>): Place | null =>
  view.unsure?.tail.at(-1) ?? phoneOn(view).place
