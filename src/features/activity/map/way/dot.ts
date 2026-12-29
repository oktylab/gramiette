import type { MapInk } from '@/config/map'

// px
const DOT = { radius: 9, halo: 13 }
const BEAM = { long: 46, wide: 0.62 }
const DEGREE = Math.PI / 180

interface Point {
  x: number
  y: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function drawDot(pen: CanvasRenderingContext2D, { x, y }: Point, ink: MapInk, strength: number): void {
  disc(pen, { x, y }, DOT.halo, ink.halo)
  pen.globalAlpha = strength
  disc(pen, { x, y }, DOT.radius, ink.way)
  pen.globalAlpha = 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The circle somebody may be in, which gets smaller while the phone finds out.
export function drawDoubt(pen: CanvasRenderingContext2D, at: Point, ink: MapInk, radius: number): void {
  if (radius <= DOT.halo) return
  pen.globalAlpha = 0.12
  disc(pen, at, radius, ink.way)
  pen.globalAlpha = 1
}

interface Turned {
  /** degrees clockwise from straight up */
  turn: number
  /** degrees the map leans over */
  lean: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Light that falls the way somebody faces. It lies on the ground, so it is flatter on a map that leans.
export function drawBeam(pen: CanvasRenderingContext2D, { x, y }: Point, ink: MapInk, { turn, lean }: Turned): void {
  pen.save()
  pen.translate(x, y)
  pen.scale(1, Math.max(0.5, Math.cos(lean * DEGREE)))
  pen.rotate(turn * DEGREE)
  const light = pen.createRadialGradient(0, 0, DOT.radius, 0, 0, BEAM.long)
  light.addColorStop(0, `${ink.way}b0`)
  light.addColorStop(1, `${ink.way}00`)
  pen.fillStyle = light
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.arc(0, 0, BEAM.long, -Math.PI / 2 - BEAM.wide, -Math.PI / 2 + BEAM.wide)
  pen.closePath()
  pen.fill()
  pen.restore()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function disc(pen: CanvasRenderingContext2D, { x, y }: Point, radius: number, color: string): void {
  pen.fillStyle = color
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.fill()
}
