import type { MapView, ShownWay } from '@/map/mapView'
import type { MapLooks } from './useMapLooks'

export const TOP = 60

export const NO_PARTS: ShownWay['parts'] = []

export const NO_RAW: ShownWay['raw'] = []

export const NOTHING = {
  at: null,
  again: null,
  unsure: null,
  marked: null,
  focus: null,
  bendable: null,
  touch: null,
  isLive: false,
  began: null,
}

const PANEL = 0.5

export function viewAhead({ right, ...looks }: MapLooks, high: number): MapView {
  return {
    ...NOTHING,
    ...looks,
    covered: { top: TOP, bottom: right ? 0 : Math.round(high * PANEL), right },
    track: null,
    parts: NO_PARTS,
    raw: NO_RAW,
    marks: [],
    levels: null,
    isLive: true,
    isEdited: false,
  }
}
