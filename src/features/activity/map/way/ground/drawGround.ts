import type { MapInk } from '@/config/map'
import type { Place } from '@/rules/activity/distance'
import type { Ground } from './groundOf'

interface Look {
  ink: MapInk
  /** 1 as it was meant */
  much: number
  project: (place: Place) => { x: number; y: number } | null
}

// The ground the phone may have been on, on a flat map. On hills and houses `GroundLayer` wraps it.
export function drawGround(pen: CanvasRenderingContext2D, grounds: Ground[], look: Look): void {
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
