import type { ActivityPart } from '@/frontend/schemas/activityParts'
import type { MapShownWay, MapView } from '@/frontend/schemas/map/mapView'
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const north = (metres: number): number => metres / 111_195

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function walked(steps: number, breakAfter = steps): MapShownWay {
  const at = Array.from({ length: steps }, (_, i) => i)
  const part = (from: number, to: number): MapShownWay['parts'][number] => ({
    ...unsurePart(),
    is: 'gone',
    from,
    to,
    ids: at.slice(from, to + 1),
    places: at.slice(from, to + 1).map((i) => ({ lat: north(i), lon: 0 })),
  })
  const parts = [
    part(0, Math.min(breakAfter, steps - 1)),
    ...(breakAfter < steps ? [part(breakAfter + 1, steps - 1)] : []),
  ]
  const track: MapShownWay['track'] = {
    v: 1,
    t: at,
    lat: at.map(north),
    lon: at.map(() => 0),
    h: at.map(() => null),
    after: [],
    air: false,
  }
  return { at, parts, track }
}
