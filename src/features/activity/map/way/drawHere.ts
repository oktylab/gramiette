import type { Map as Canvas } from 'maplibre-gl'
import { type MapInk, SURE_M } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import type { Whereabout } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { DOT, drawBeam, drawDot, flatOf } from './dot'
import { type Ground, groundOf } from './ground/groundOf'
import type { Shown } from './Glide'
import { drawScatter } from './ground/scatter'
import { blink, drawEnd, wayOf } from './lines/strokes'

// What is recorded and may still be wrong, because the phone is only just finding out where it is.
export interface Unsure {
  places: Place[]
  /** metres each of them may be off; 0 on the line */
  doubts: number[]
  /** the newest place is not sure yet */
  isSettling: boolean
}

// How much of the circle is seen, 1 as it was meant.
export const muchOf = ({ areaColour }: MapFine): number => areaColour / 100

export interface Here {
  map: Canvas
  ink: MapInk
  fine: MapFine
  shown: Shown
  now: Whereabout
  unsure: Unsure | null
  isBefore: (place: Place) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the phone is and which way it points. While it is not sure, the circle it is in blinks softly. Answers whether it
// still does.
export function drawHere(pen: CanvasRenderingContext2D, here: Here): boolean {
  const { map, ink, fine, shown, now, unsure, isBefore } = here
  const { place, heading } = shown
  // the place from before says nothing about now
  if (!place || now.isOff || !isBefore(place)) return false
  const size = fine.markerSize / 100
  const at = map.project([place.lon, place.lat])
  const lean = map.getPitch()
  if (unsure && !unsure.isSettling) drawSure(pen, here)
  pen.save()
  if (!isSure(here)) pen.globalAlpha = 0.25 + blink()
  if (heading !== null)
    drawBeam(pen, at, ink.along[2], { size, lean, much: fine.beam / 100, turn: heading - map.getBearing() })
  drawDot(pen, at, ink.along[2], DOT * size)
  pen.restore()
  return !isSure(here)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From the last place that counts to where the phone is.
function drawSure(pen: CanvasRenderingContext2D, { map, ink, fine, shown, unsure, isBefore }: Here): void {
  const path = new Path2D()
  for (const { lat, lon } of [...(unsure?.places ?? []), ...(shown.place ? [shown.place] : [])].filter(isBefore)) {
    const { x, y } = map.project([lon, lat])
    path.lineTo(x, y)
  }
  drawEnd(pen, path, { ink: { ...ink, way: ink.along[2] }, way: wayOf(fine) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The ground the phone may be on now, together with where it was unsure since the last place that counts.
export function groundHere({ place, isOff, acc }: Whereabout, unsure: Unsure | null, fine: MapFine): Ground[] {
  if (!place || isOff || (unsure ? !unsure.isSettling : (acc ?? 0) <= SURE_M)) return []
  const { places = [], doubts = [] } = unsure ?? {}
  return groundOf(
    [
      { places, doubts },
      { places: [place], doubts: [acc ?? 0] },
    ],
    fine,
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A dot for each place it said, as it will be kept.
export function drawLoose(pen: CanvasRenderingContext2D, { map, ink, fine, unsure, isBefore }: Here): void {
  if (!unsure?.isSettling) return
  const dots = unsure.places.filter(isBefore).map(({ lat, lon }) => map.project([lon, lat]))
  drawScatter(pen, dots, { color: ink.along[2], fine, flat: flatOf(map.getPitch()) })
}

const isSure = ({ now: { acc }, unsure }: Here): boolean => acc !== null && acc <= SURE_M && !unsure?.isSettling
