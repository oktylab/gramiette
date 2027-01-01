import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { DEGREE } from '@/shared/config/system/units'
import type { Map as Canvas } from 'maplibre-gl'
import { MAP_BEAM, MAP_DOT } from '@/frontend/config/map/mapMarks'
import type { MapFine } from '@/frontend/config/map/mapFine'
import { flatOf, screenOf } from '@/frontend/services/map/camera/mapEye'
import type { MapUnsure } from '@/frontend/schemas/map/mapView'
import { drawDot } from '@/frontend/services/map/line/mapPen'
import { blink } from '@/frontend/services/map/line/mapStrokes'
import type { RecorderWhereabout } from '@/frontend/services/recorder/RecorderWhereabouts'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import type { MapShownDot } from './MapGlide'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Here {
  map: Canvas
  fine: MapFine
  color: string
  shown: MapShownDot
  now: RecorderWhereabout
  unsure: MapUnsure | null
  isBefore: (place: LinePlace) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawBeam(
  pen: CanvasRenderingContext2D,
  { x, y }: UiPoint,
  color: string,
  { turn, lean, size, much }: { turn: number; lean: number; size: number; much: number },
): void {
  pen.save()
  pen.translate(x, y)
  pen.scale(size, size * flatOf(lean))
  pen.rotate((turn - 90) * DEGREE)
  const light = pen.createRadialGradient(0, 0, MAP_DOT.radiusPx, 0, 0, MAP_BEAM.farPx)
  light.addColorStop(0, color)
  light.addColorStop(1, `${color}00`)
  pen.globalAlpha *= Math.min(1, MAP_BEAM.strength * much)
  pen.fillStyle = light
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.arc(0, 0, MAP_BEAM.farPx, -MAP_BEAM.sideDegrees * DEGREE, MAP_BEAM.sideDegrees * DEGREE)
  pen.fill()
  pen.restore()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapDrawHere(pen: CanvasRenderingContext2D, here: Here): boolean {
  const { map, color, fine, shown, now, isBefore } = here
  const { place, heading } = shown
  if (!place || now.isOff || !isBefore(place)) return false
  const size = fine.markerSize / 100
  const at = screenOf(map)(place)
  const lean = map.getPitch()
  pen.save()
  if (!isSure(here)) pen.globalAlpha = now.acc === null ? blink() : 0.25 + blink()
  if (heading !== null)
    drawBeam(pen, at, color, { size, lean, much: fine.beam / 100, turn: heading - map.getBearing() })
  drawDot(pen, at, color, MAP_DOT.radiusPx * size)
  pen.restore()
  return !isSure(here)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isSure = ({ now: { acc }, unsure }: Here): boolean =>
  acc !== null && (unsure ? !unsure.isSettling : acc <= MAP_DOT.sureM)
