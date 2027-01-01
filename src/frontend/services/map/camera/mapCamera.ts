import type { Map as Canvas, PaddingOptions } from 'maplibre-gl'
import { MAP_CAMERA } from '@/frontend/config/map/mapCamera'
import { MAP_ZOOM } from '@/frontend/config/map/map'
import { MAP_FINE } from '@/frontend/config/map/mapFine'
import { MAP_AREA } from '@/frontend/config/map/mapOffline'
import type { MapView } from '@/frontend/schemas/map/mapView'
import { type MapArea, areaAround, edgesOf } from '@/frontend/utils/map/mapArea'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { lonNear } from '@/frontend/utils/map/mapSquare'
import { screenOf } from './mapEye'
import { type LinePlace, placesOf } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Going {
  duration: number
  isAsked: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function zoomAt(place: LinePlace): number {
  if (mapOffline.has(place)) return MAP_ZOOM.here
  return MAP_AREA.zoom + Math.log2(MAP_CAMERA.startPx / (areaAround(place).across * MAP_CAMERA.tilePx))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function showArea(canvas: Canvas, area: MapArea, padding: PaddingOptions, duration: number): void {
  canvas.setPadding(padding)
  canvas.fitBounds(edgesOf(area), { bearing: 0, padding: MAP_CAMERA.areaEdgePx, duration })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const sharpnessOf = ({ fine }: MapView): number =>
  fine.sharpness === MAP_FINE.sharpness.first ? Math.min(fine.sharpness, window.devicePixelRatio) : fine.sharpness

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function setLens(canvas: Canvas, { fine }: MapView): void {
  canvas.setVerticalFieldOfView(fine.lens === MAP_FINE.lens.first ? MAP_CAMERA.usualLensDegrees : fine.lens)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const pointOf = ({ lat, lon }: LinePlace): [number, number] => [lon, lat]

export const tiltOf = ({ is3d, fine }: MapView): number => (is3d ? fine.tilt : 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function boundsOf(places: LinePlace[]): [number, number, number, number] | null {
  if (!places.length) return null
  const first = places[0]?.lon ?? 0
  const bounds: [number, number, number, number] = [Infinity, 90, -Infinity, -90]
  for (const place of places) {
    const { lat } = place
    const lon = lonNear(place.lon, first)
    bounds[0] = Math.min(bounds[0], lon)
    bounds[1] = Math.min(bounds[1], lat)
    bounds[2] = Math.max(bounds[2], lon)
    bounds[3] = Math.max(bounds[3], lat)
  }
  return bounds
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const isCovered = ({ covered: before }: MapView, { covered }: MapView): boolean =>
  covered.bottom !== before.bottom || covered.right !== before.right

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isElsewhere(before: MapView, view: MapView): boolean {
  if (before.isLive !== view.isLive) return true
  if (view.isLive) return view.is3d !== before.is3d
  const isPutRight = !!view.focus && view.focus === before.focus && view.is3d === before.is3d
  return !isPutRight && (['track', 'at', 'is3d', 'focus'] as const).some((key) => view[key] !== before[key])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function showWay(canvas: Canvas, view: MapView, { duration, isAsked }: Going): boolean {
  const { track, parts, focus, covered } = view
  const all = (): LinePlace[] => [...(track ? placesOf(track) : []), ...parts.flatMap(({ places }) => places)]
  const bounds = track && boundsOf(focus ?? all())
  if (!bounds) return false
  if (focus && !isAsked && isSeen(canvas, view)) return true
  measure(canvas)
  canvas.setPadding({ ...covered, left: 0 })
  const north = { pitch: tiltOf(view), bearing: 0 }
  const maxZoom = focus ? MAP_CAMERA.closestZoom : MAP_ZOOM.closest
  const room = canvas.getContainer().clientHeight - covered.top - covered.bottom
  if (room < MAP_CAMERA.leastRoomPx) return true
  const padding = MAP_CAMERA.edgePx[room < MAP_CAMERA.lowRoomPx ? 'seen' : 'placed']
  canvas.fitBounds(bounds, { ...north, padding, maxZoom, duration })
  return true
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isSeen(canvas: Canvas, view: MapView): boolean {
  const { focus, covered } = view
  if (Math.abs(canvas.getPitch() - tiltOf(view)) > 1) return false
  const { clientWidth, clientHeight } = canvas.getCanvas()
  const dots = (focus ?? []).map(screenOf(canvas))
  const [xs, ys] = [dots.map(({ x }) => x), dots.map(({ y }) => y)]
  const [west, east, north, south] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const edge = MAP_CAMERA.edgePx.seen
  const isFree =
    west > edge &&
    east < clientWidth - covered.right - edge &&
    north > covered.top &&
    south < clientHeight - covered.bottom - edge
  const isLarge = dots.length < 2 || Math.max(east - west, south - north) >= MAP_CAMERA.leastPx
  return isFree && (isLarge || canvas.getZoom() >= MAP_CAMERA.closestZoom - 0.5)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function measure(canvas: Canvas): void {
  const [box, drawn] = [canvas.getContainer(), canvas.getCanvas()]
  if (box.clientHeight !== drawn.clientHeight || box.clientWidth !== drawn.clientWidth) canvas.resize()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function zoomBack(place: LinePlace | null, { isLive, again }: MapView, zoom: number): number {
  const near = place ? zoomAt(place) : MAP_ZOOM.here
  return place && isLive && !again && !mapOffline.has(place) ? near : Math.max(near, zoom)
}
