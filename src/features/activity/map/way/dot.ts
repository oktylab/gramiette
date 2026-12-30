import type { MapInk } from '@/config/map'

// px
const DOT = { radius: 9 }
// a rounded arrow head around the place, its tip up: to the tip, to the two ends, and to the notch between them
const ARROW = { tip: -20, end: 15, wide: 14.5, notch: 8, round: 5 }
// The map shows around it, so that it never runs into its own way.
const GAP = 4
const SHADOW = { color: 'rgba(0, 0, 0, 0.45)', blur: 9, down: 3 }
const DEGREE = Math.PI / 180

interface Point {
  x: number
  y: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A place on the way, and somebody whose phone does not know where it points.
export function drawDot(pen: CanvasRenderingContext2D, { x, y }: Point, ink: MapInk, look: Look): void {
  const shape = new Path2D()
  shape.arc(0, 0, DOT.radius, 0, 2 * Math.PI)
  pen.save()
  pen.translate(x, y)
  pen.scale(look.size, look.size)
  put(pen, shape, ink, look.strength)
  pen.restore()
}

interface Look {
  strength: number
  /** 1 is the usual size */
  size: number
}

interface Turned extends Look {
  /** degrees clockwise from straight up */
  turn: number
  /** degrees the map leans over */
  lean: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// It points the way somebody faces, and lies on the ground: flatter on a map that leans.
export function drawArrow(pen: CanvasRenderingContext2D, { x, y }: Point, ink: MapInk, turned: Turned): void {
  const { tip, end, wide, notch, round } = ARROW
  const shape = new Path2D()
  shape.moveTo(wide / 2, (tip + end) / 2)
  shape.arcTo(wide, end, 0, notch, round / 2)
  shape.arcTo(0, notch, -wide, end, round)
  shape.arcTo(-wide, end, 0, tip, round / 2)
  shape.arcTo(0, tip, wide, end, round / 2)
  shape.closePath()
  pen.save()
  pen.translate(x, y)
  pen.scale(turned.size, turned.size * Math.max(0.7, Math.cos(turned.lean * DEGREE)))
  pen.rotate(turned.turn * DEGREE)
  put(pen, shape, ink, turned.strength)
  pen.restore()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The circle somebody may be in, which gets smaller while the phone finds out.
export function drawDoubt(
  pen: CanvasRenderingContext2D,
  { x, y }: Point,
  ink: MapInk,
  { radius, alpha }: { radius: number; alpha: number },
): void {
  if (radius <= 2 * DOT.radius) return
  pen.save()
  pen.globalAlpha = alpha
  pen.fillStyle = ink.way
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.fill()
  pen.restore()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// It is cut free from what was drawn before, and a soft shadow lifts it off the map.
function put(pen: CanvasRenderingContext2D, shape: Path2D, ink: MapInk, strength: number): void {
  pen.globalCompositeOperation = 'destination-out'
  pen.lineWidth = 2 * GAP
  pen.lineJoin = 'round'
  pen.stroke(shape)
  pen.fill(shape)
  pen.globalCompositeOperation = 'source-over'
  pen.shadowColor = SHADOW.color
  pen.shadowBlur = SHADOW.blur
  pen.shadowOffsetY = SHADOW.down
  pen.globalAlpha = strength
  pen.fillStyle = ink.way
  pen.fill(shape)
}
