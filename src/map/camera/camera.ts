import type { Map as Canvas, PaddingOptions } from 'maplibre-gl'
import { MAP_ZOOM } from '@/config/map'
import { MAP_FINE } from '@/config/mapFine'
import { AREA } from '@/config/offlineMap'
import type { MapView } from '@/map/mapView'
import { type Area, areaAround, edgesOf } from '@/page/atlas/offline/area'
import { offlineMaps } from '@/page/atlas/offline/OfflineMaps'
import { type Place, placesOf } from '@/rules/activity/line/line'

const SEEN = 270

const TILE = 512

const EDGE = 44

const USUAL_LENS = 36.87

const KEEPS = ['track', 'at', 'is3d', 'focus'] as const

const LEAST_PX = 46

const CLOSEST = 18

const VIEW_EDGE = { seen: 22, placed: 44 }

const LOW_ROOM_PX = 300

const LEAST_ROOM_PX = 110

interface Going {
  duration: number
  isAsked: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function zoomAt(place: Place): number {
  if (offlineMaps.has(place)) return MAP_ZOOM.here
  return AREA.zoom + Math.log2(SEEN / (areaAround(place).across * TILE))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function showArea(canvas: Canvas, area: Area, padding: PaddingOptions, duration: number): void {
  canvas.setPadding(padding)
  canvas.fitBounds(edgesOf(area), { bearing: 0, padding: EDGE, duration })
}

export const sharpnessOf = ({ fine }: MapView): number =>
  fine.sharpness === MAP_FINE.sharpness.first ? Math.min(fine.sharpness, window.devicePixelRatio) : fine.sharpness

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function setLens(canvas: Canvas, { fine }: MapView): void {
  canvas.setVerticalFieldOfView(fine.lens === MAP_FINE.lens.first ? USUAL_LENS : fine.lens)
}

export const pointOf = ({ lat, lon }: Place): [number, number] => [lon, lat]

export const leanOf = ({ is3d, fine }: MapView): number => (is3d ? fine.tilt : 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function boundsOf(places: Place[]): [number, number, number, number] | null {
  if (!places.length) return null
  const bounds: [number, number, number, number] = [180, 90, -180, -90]
  for (const { lat, lon } of places) {
    bounds[0] = Math.min(bounds[0], lon)
    bounds[1] = Math.min(bounds[1], lat)
    bounds[2] = Math.max(bounds[2], lon)
    bounds[3] = Math.max(bounds[3], lat)
  }
  return bounds
}

export const isCovered = ({ covered: before }: MapView, { covered }: MapView): boolean =>
  covered.bottom !== before.bottom || covered.right !== before.right

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isElsewhere(before: MapView, view: MapView): boolean {
  if (before.isLive !== view.isLive) return true
  if (view.isLive) return view.is3d !== before.is3d
  const isPutRight = !!view.focus && view.focus === before.focus && view.is3d === before.is3d
  return !isPutRight && KEEPS.some((key) => view[key] !== before[key])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function showWay(canvas: Canvas, view: MapView, { duration, isAsked }: Going): boolean {
  const { track, parts, focus, covered } = view
  const all = (): Place[] => [...(track ? placesOf(track) : []), ...parts.flatMap(({ places }) => places)]
  const bounds = track && boundsOf(focus ?? all())
  if (!bounds) return false
  if (focus && !isAsked && isSeen(canvas, view)) return true
  measure(canvas)
  canvas.setPadding({ ...covered, left: 0 })
  const north = { pitch: leanOf(view), bearing: 0 }
  const maxZoom = focus ? CLOSEST : MAP_ZOOM.closest
  const room = canvas.getContainer().clientHeight - covered.top - covered.bottom
  if (room < LEAST_ROOM_PX) return true
  const padding = room < LOW_ROOM_PX ? VIEW_EDGE.seen : VIEW_EDGE.placed
  canvas.fitBounds(bounds, { ...north, padding, maxZoom, duration })
  return true
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isSeen(canvas: Canvas, view: MapView): boolean {
  const { focus, covered } = view
  if (Math.abs(canvas.getPitch() - leanOf(view)) > 1) return false
  const { clientWidth, clientHeight } = canvas.getCanvas()
  const dots = (focus ?? []).map((place) => canvas.project(pointOf(place)))
  const [xs, ys] = [dots.map(({ x }) => x), dots.map(({ y }) => y)]
  const [west, east, north, south] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const isFree =
    west > VIEW_EDGE.seen &&
    east < clientWidth - covered.right - VIEW_EDGE.seen &&
    north > covered.top &&
    south < clientHeight - covered.bottom - VIEW_EDGE.seen
  const isLarge = dots.length < 2 || Math.max(east - west, south - north) >= LEAST_PX
  return isFree && (isLarge || canvas.getZoom() >= CLOSEST - 0.5)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function measure(canvas: Canvas): void {
  const [box, drawn] = [canvas.getContainer(), canvas.getCanvas()]
  if (box.clientHeight !== drawn.clientHeight || box.clientWidth !== drawn.clientWidth) canvas.resize()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function zoomBack(place: Place | null, { isLive, again }: MapView, zoom: number): number {
  const near = place ? zoomAt(place) : MAP_ZOOM.here
  return place && isLive && !again && !offlineMaps.has(place) ? near : Math.max(near, zoom)
}
