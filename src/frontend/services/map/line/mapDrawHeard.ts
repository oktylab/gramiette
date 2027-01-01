import type { Map as Canvas } from 'maplibre-gl'
import type { MapInk } from '@/frontend/config/map/map'
import { MAP_HEARD } from '@/frontend/config/map/mapLine'
import type { MapHeard } from '@/frontend/schemas/map/mapView'
import { beforeTheEye, screenOf } from '@/frontend/services/map/camera/mapEye'
import { drawDot } from '@/frontend/services/map/line/mapPen'
import { EARTH_M, DEGREE } from '@/shared/config/system/units'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Look {
  map: Canvas
  ink: MapInk
  from: LinePlace
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapDrawHeard(
  pen: CanvasRenderingContext2D,
  heard: readonly MapHeard[],
  { map, ink, from }: Look,
): void {
  const [isBefore, onScreen] = [beforeTheEye(map), screenOf(map)]
  if (!isBefore(from)) return
  const { radiusPx, edgePx, linePx, corners, groundAlpha } = MAP_HEARD
  const start = onScreen(from)
  for (const one of heard.filter(isBefore)) {
    const color = one.isOfNetworks ? ink.networks : ink.words
    const at = onScreen(one)
    const ring = new Path2D()
    for (let i = 0; i < corners; i++) {
      const { x, y } = onScreen(placeFrom(one, one.acc, (i / corners) * 2 * Math.PI))
      ring[i ? 'lineTo' : 'moveTo'](x, y)
    }
    ring.closePath()
    pen.save()
    pen.fillStyle = color
    pen.strokeStyle = color
    pen.lineWidth = linePx
    pen.globalAlpha = groundAlpha
    pen.fill(ring)
    pen.globalAlpha = 1
    pen.stroke(ring)
    pen.beginPath()
    pen.moveTo(start.x, start.y)
    pen.lineTo(at.x, at.y)
    pen.stroke()
    pen.restore()
    drawDot(pen, at, ink.halo, radiusPx + edgePx)
    drawDot(pen, at, color, radiusPx)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeFrom({ lat, lon }: LinePlace, metres: number, turn: number): LinePlace {
  const perMetre = 1 / (EARTH_M * DEGREE)
  return {
    lat: lat + Math.cos(turn) * metres * perMetre,
    lon: lon + (Math.sin(turn) * metres * perMetre) / Math.cos(lat * DEGREE),
  }
}
