import type { Handle } from './dotsOn'
import type { Point } from './drawHandles'

// px from a dot to its cross, and from that to where the map ends
const FAR = 36
const EDGE = 26
// how much a line has to bend for one side of it to be the outer one
const BENT = 0.3

// The part of the map that is free, in px.
export interface Room {
  top: number
  right: number
  bottom: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the cross of a dot stands: on the outer side of the corner that the line makes there, off the line and out from under
// a finger, or on the other side where the map ends.
export function besideDot(dot: Handle, room: Room): Point {
  const [one, other] = [toward(dot, dot.before), toward(dot, dot.after)]
  const inner = { x: one.x + other.x, y: one.y + other.y }
  const long = Math.hypot(inner.x, inner.y)
  // on a straight line there is no outer side, and the one above it is seen beside a finger
  const above = one.x > 0 ? { x: one.y, y: -one.x } : { x: -one.y, y: one.x }
  const out = long > BENT ? { x: -inner.x / long, y: -inner.y / long } : above
  const sides = [out, { x: -out.x, y: -out.y }].map(({ x, y }) => ({ x: dot.x + FAR * x, y: dot.y + FAR * y }))
  return sides.find((side) => isIn(room, side)) ?? { x: dot.x + (dot.x < room.right / 2 ? FAR : -FAR), y: dot.y }
}

const isIn = ({ top, right, bottom }: Room, { x, y }: Point): boolean =>
  x > EDGE && x < right - EDGE && y > top && y < bottom - EDGE

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function toward(from: Point, to: Point | null): Point {
  if (!to) return { x: 0, y: 0 }
  const far = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: (to.x - from.x) / far, y: (to.y - from.y) / far }
}
