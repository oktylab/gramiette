import type { MapInk } from '@/config/map'
import { drawDot, drawRing } from '@/features/activity/map/way/dot'
import { stroke, type WayLook } from '@/features/activity/map/way/lines/strokes'
import type { Handle } from './dotsOn'

export interface Point {
  x: number
  y: number
}

export interface Look {
  ink: MapInk
  way: WayLook
}

// px: a dot, the one under a finger, the ground around each and around that; where a new one can come, and its plus; the cross
const DOT = { radius: 7, edge: 2.5, held: 10, near: 16, ring: 34 }
const NEW = { radius: 8, edge: 1.5, arm: 3.75 }
const CROSS = { radius: 12, edge: 1.5, arm: 4 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A white dot with a rim stands on the line. Where there could be one more is a small plus.
export function drawHandle(pen: CanvasRenderingContext2D, dot: Handle, ink: MapInk): void {
  if (dot.isNew) return drawSign(pen, dot, { ...NEW, ink, isTurned: false })
  // seen before anybody has touched one: this is what a finger takes
  drawRing(pen, dot, ink, DOT.near)
  drawDot(pen, dot, ink.halo, DOT.radius + DOT.edge)
  drawDot(pen, dot, ink.way, DOT.radius)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawHeld(pen: CanvasRenderingContext2D, at: Point, ink: MapInk): void {
  drawRing(pen, at, ink, DOT.ring)
  drawDot(pen, at, ink.halo, DOT.held + DOT.edge)
  drawDot(pen, at, ink.way, DOT.held)
}

// Takes the dot away that it stands beside.
export const drawCross = (pen: CanvasRenderingContext2D, at: Point, ink: MapInk): void =>
  drawSign(pen, at, { ...CROSS, ink, isTurned: true })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line as it goes over the dot under a finger.
export function drawPulled(
  pen: CanvasRenderingContext2D,
  { dot, to }: { dot: Handle; to: Point },
  { ink, way }: Look,
): void {
  const path = new Path2D()
  for (const at of [dot.before, to, dot.after]) if (at) path.lineTo(at.x, at.y)
  stroke(pen, path, { color: ink.halo, width: way.halo, alpha: way.haloAlpha })
  stroke(pen, path, { color: ink.along[1], width: way.width })
}

interface Sign {
  ink: MapInk
  radius: number
  edge: number
  arm: number
  /** a cross and no plus */
  isTurned: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawSign(pen: CanvasRenderingContext2D, at: Point, { ink, radius, edge, arm, isTurned }: Sign): void {
  drawDot(pen, at, ink.way, radius + edge)
  drawDot(pen, at, ink.halo, radius)
  pen.save()
  pen.translate(at.x, at.y)
  if (isTurned) pen.rotate(Math.PI / 4)
  pen.beginPath()
  pen.moveTo(-arm, 0)
  pen.lineTo(arm, 0)
  pen.moveTo(0, -arm)
  pen.lineTo(0, arm)
  pen.lineWidth = 2
  pen.strokeStyle = ink.way
  pen.stroke()
  pen.restore()
}
