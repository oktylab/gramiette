import type { ActivityPart } from '@/frontend/schemas/activityParts'
import type { MapView } from '@/frontend/schemas/map/mapView'
import { fine } from './fine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unsurePart(lon = 2.35, doubts = [30]): ActivityPart {
  const places = Array.from({ length: 60 }, (_, i) => ({ lat: 48.85 + i / 1e5, lon }))
  return {
    is: 'unsure',
    from: 0,
    to: 59,
    isSaid: false,
    isJump: false,
    places,
    ids: places.map((_, i) => i),
    doubts: places.map((_, i) => doubts[i] ?? 30),
    doubtM: 30,
    strays: [],
    steps: null,
    began: 0,
    ended: 59,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapView(over: Partial<MapView>): MapView {
  const part = unsurePart()
  return {
    theme: 'dark',
    is3d: true,
    hasNames: true,
    hasHouses: true,
    fine: fine(),
    covered: { top: 0, bottom: 300, right: 0 },
    track: { lat: part.places.map(({ lat }) => lat), lon: part.places.map(({ lon }) => lon) },
    parts: [part],
    raw: [],
    heard: [],
    marks: [],
    levels: null,
    marked: null,
    focus: null,
    bendable: null,
    touch: null,
    at: null,
    again: null,
    unsure: null,
    isLive: false,
    isEdited: false,
    ...over,
  }
}
