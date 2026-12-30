import type { Map as Canvas } from 'maplibre-gl'
import { MAP_ZOOM } from '@/config/map'
import type { Place } from '@/rules/activity/distance'
import { leanOf, type MapView, pointOf } from '@/features/activity/map/mapView'
import { boundsOf, placesOf } from '@/features/activity/map/way/lines/wayLines'

// What is looked at closely is at least this many px long, or the map goes nearer, up to the zoom. One place is seen anyway.
const LEAST_PX = 46
const CLOSEST = 18
const EDGE = { seen: 22, placed: 44 }
// With the card pulled up there is little room over it, and the way would shrink to a crumb in that.
const LOW_ROOM_PX = 300
const LEAST_ROOM_PX = 110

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
  const room = canvas.getContainer().clientHeight - covered.top - covered.bottom
  // in a crack nothing fits, and the map would fly away to show half the country
  if (room < LEAST_ROOM_PX) return true
  const padding = room < LOW_ROOM_PX ? EDGE.seen : EDGE.placed
  canvas.fitBounds(bounds, { ...north, padding, maxZoom, duration })
  return true
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All that is looked at stands free on the map, and large enough: then the map stays where a finger left it.
function isSeen(canvas: Canvas, view: MapView): boolean {
  const { focus, covered } = view
  if (Math.abs(canvas.getPitch() - leanOf(view)) > 1) return false
  const { clientWidth, clientHeight } = canvas.getCanvas()
  const dots = (focus ?? []).map((place) => canvas.project(pointOf(place)))
  const [xs, ys] = [dots.map(({ x }) => x), dots.map(({ y }) => y)]
  const [west, east, north, south] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const isFree =
    west > EDGE.seen &&
    east < clientWidth - covered.right - EDGE.seen &&
    north > covered.top &&
    south < clientHeight - covered.bottom - EDGE.seen
  const isLarge = dots.length < 2 || Math.max(east - west, south - north) >= LEAST_PX
  return isFree && (isLarge || canvas.getZoom() >= CLOSEST - 0.5)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// On the page of an activity the map has more room than it had while that was going on, and it hears of it only later. Until
// then nothing would fit, and the map would stay where it is.
function measure(canvas: Canvas): void {
  const [box, drawn] = [canvas.getContainer(), canvas.getCanvas()]
  if (box.clientHeight !== drawn.clientHeight || box.clientWidth !== drawn.clientWidth) canvas.resize()
}
