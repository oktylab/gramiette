import { DEGREE } from '@/domain/units'
import type { Map as Canvas } from 'maplibre-gl'
import { SURE_M } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { flatOf } from '@/map/camera/eye'
import type { Unsure } from '@/map/mapView'
import { DOT, drawDot, type Point } from '@/map/pen/pen'
import { blink } from '@/map/pen/strokes'
import type { Whereabout } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/line/line'
import { type Ground, groundOf } from './doubt'
import { drawScatter } from './drawScatter'
import type { Shown } from './Glide'

const BEAM = { far: 70, side: 30, strength: 0.5 }

interface Here {
  map: Canvas
  fine: MapFine
  color: string
  shown: Shown
  now: Whereabout
  unsure: Unsure | null
  isBefore: (place: Place) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawBeam(
  pen: CanvasRenderingContext2D,
  { x, y }: Point,
  color: string,
  { turn, lean, size, much }: { turn: number; lean: number; size: number; much: number },
): void {
  pen.save()
  pen.translate(x, y)
  pen.scale(size, size * flatOf(lean))
  pen.rotate((turn - 90) * DEGREE)
  const light = pen.createRadialGradient(0, 0, DOT, 0, 0, BEAM.far)
  light.addColorStop(0, color)
  light.addColorStop(1, `${color}00`)
  pen.globalAlpha *= Math.min(1, BEAM.strength * much)
  pen.fillStyle = light
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.arc(0, 0, BEAM.far, -BEAM.side * DEGREE, BEAM.side * DEGREE)
  pen.fill()
  pen.restore()
}

export const muchOf = ({ areaColour }: MapFine): number => areaColour / 100

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawHere(pen: CanvasRenderingContext2D, here: Here): boolean {
  const { map, color, fine, shown, now, isBefore } = here
  const { place, heading } = shown
  if (!place || now.isOff || !isBefore(place)) return false
  const size = fine.markerSize / 100
  const at = map.project([place.lon, place.lat])
  const lean = map.getPitch()
  pen.save()
  if (!isSure(here)) pen.globalAlpha = 0.25 + blink()
  if (heading !== null)
    drawBeam(pen, at, color, { size, lean, much: fine.beam / 100, turn: heading - map.getBearing() })
  drawDot(pen, at, color, DOT * size)
  pen.restore()
  return !isSure(here)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function drawLoose(pen: CanvasRenderingContext2D, { map, color, fine, unsure, isBefore }: Here): void {
  if (!unsure?.isSettling) return
  const dots = unsure.places.filter(isBefore).map(({ lat, lon }) => map.project([lon, lat]))
  drawScatter(pen, dots, { color, fine, flat: flatOf(map.getPitch()) })
}

const isSure = ({ now: { acc }, unsure }: Here): boolean => acc !== null && acc <= SURE_M && !unsure?.isSettling
