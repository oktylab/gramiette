import type { UiPoint } from '@/frontend/schemas/uiShapes'
import type { MapInk } from '@/frontend/config/map/map'
import type { MapGround } from '@/frontend/utils/map/mapGround'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Look {
  ink: MapInk
  much: number
  project: (place: LinePlace) => UiPoint | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapDrawGround(pen: CanvasRenderingContext2D, grounds: MapGround[], look: Look): void {
  const { ink, much, project } = look
  pen.save()
  pen.globalAlpha = Math.min(1, ink.doubt * much)
  pen.fillStyle = ink.unsure
  for (const ground of grounds) {
    const path = new Path2D()
    for (const outline of ground.outlines) {
      const line = outline.flatMap((place) => project(place) ?? [])
      for (const [i, { x, y }] of line.entries()) path[i ? 'lineTo' : 'moveTo'](x, y)
      if (line.length) path.closePath()
    }
    pen.fill(path, 'evenodd')
  }
  pen.restore()
}
