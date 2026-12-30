import type { Map as Canvas } from 'maplibre-gl'
import { MAP_ZOOM } from '@/config/map'
import type { Place } from '@/rules/activity/distance'
import { leanOf, type MapView, pointOf } from '@/features/activity/map/mapView'
import { boundsOf, placesOf } from '@/features/activity/map/way/lines/wayLines'

// What is looked at closely is at least this many px long, or the map goes nearer, up to the zoom.
const LEAST_PX = 70
const CLOSEST = 18
const EDGE = { seen: 22, placed: 44 }

interface Going {
  duration: number
  /** with a tap, or for the first time: it moves also when all can be seen already */
  isAsked: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The whole way, or the part of it that is looked at. False when there is none.
export function showWay(canvas: Canvas, view: MapView, { duration, isAsked }: Going): boolean {
  const { track, parts, focus, covered } = view
  // also what the phone was not sure of: it is drawn as well
  const all = (): Place[] => [...(track ? placesOf(track) : []), ...parts.flatMap(({ places }) => places)]
  const bounds = track && boundsOf(focus ?? all())
  if (!bounds) return false
  if (focus && !isAsked && isSeen(canvas, view)) return true
  measure(canvas)
  canvas.setPadding({ ...covered, left: 0 })
  const north = { pitch: leanOf(view), bearing: 0 }
  const maxZoom = focus ? CLOSEST : MAP_ZOOM.closest
  canvas.fitBounds(bounds, { ...north, padding: EDGE.placed, maxZoom, duration })
  return true
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All that is looked at stands free on the map, and large enough: then the map stays where a finger left it.
function isSeen(canvas: Canvas, { focus, covered }: Pick<MapView, 'focus' | 'covered'>): boolean {
  const { clientWidth, clientHeight } = canvas.getCanvas()
  const dots = (focus ?? []).map((place) => canvas.project(pointOf(place)))
  const [xs, ys] = [dots.map(({ x }) => x), dots.map(({ y }) => y)]
  const [west, east, north, south] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const isFree =
    west > EDGE.seen &&
    east < clientWidth - covered.right - EDGE.seen &&
    north > covered.top &&
    south < clientHeight - covered.bottom - EDGE.seen
  return isFree && (Math.max(east - west, south - north) >= LEAST_PX || canvas.getZoom() >= CLOSEST - 0.5)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// On the page of an activity the map has more room than it had while that was going on, and it hears of it only later. Until
// then nothing would fit, and the map would stay where it is.
function measure(canvas: Canvas): void {
  const [box, drawn] = [canvas.getContainer(), canvas.getCanvas()]
  if (box.clientHeight !== drawn.clientHeight || box.clientWidth !== drawn.clientWidth) canvas.resize()
}
