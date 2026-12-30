import type { MapInk } from '@/config/map'
import { drawDot, drawRing } from '@/map/pen/pen'
import { stroke, type WayLook } from '@/map/pen/strokes'
import type { Handle } from './dotsOn'

const DOT = { radius: 7, edge: 2.5, held: 10, near: 16, ring: 34 }

const NEW = { radius: 8, edge: 1.5, arm: 3.75 }

const CROSS = { radius: 12, edge: 1.5, arm: 4 }

export interface Point {
  x: number
  y: number
}

export interface Look {
  ink: MapInk
  way: WayLook
}

interface Sign {
  ink: MapInk
  radius: number
  edge: number
  arm: number
  isTurned: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawHandle(pen: CanvasRenderingContext2D, dot: Handle, ink: MapInk): void {
  if (dot.isNew) return drawSign(pen, dot, { ...NEW, ink, isTurned: false })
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

export const drawCross = (pen: CanvasRenderingContext2D, at: Point, ink: MapInk): void =>
  drawSign(pen, at, { ...CROSS, ink, isTurned: true })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
