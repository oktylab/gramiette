import type { MapInk } from '@/config/map'

// px: somebody, or the place where they arrived
export const DOT = 9.5
// What the phone looks at: px far, to either side in degrees, and how much ink at the dot.
const BEAM = { far: 70, side: 30, strength: 0.5 }
// What lies on the ground gets flatter on a map that leans, but never a line.
const FLATTEST = 0.45
// How much ink the ground around a point has that can be pulled.
const RING = 0.3
const DEGREE = Math.PI / 180

// How much lower than wide something is that lies on the ground of a map that leans so many degrees.
export const flatOf = (lean: number): number => Math.max(FLATTEST, Math.cos(lean * DEGREE))

interface Point {
  x: number
  y: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every mark of the way: one flat colour, and nothing around it.
export function drawDot(pen: CanvasRenderingContext2D, { x, y }: Point, color: string, radius: number): void {
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.fillStyle = color
  pen.fill()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way the phone points, on the ground: it gets less and ends nowhere.
export function drawBeam(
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Around a point that can be pulled: as large as the finger that takes it.
export function drawRing(
  pen: CanvasRenderingContext2D,
  { x, y }: Point,
  { along: [, color] }: MapInk,
  radius: number,
): void {
  pen.save()
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.globalAlpha = RING
  pen.fillStyle = color
  pen.fill()
  pen.restore()
}
