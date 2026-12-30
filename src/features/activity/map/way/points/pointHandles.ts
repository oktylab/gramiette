import type { MapInk } from '@/config/map'
import type { Place } from '@/rules/activity/distance'
import { DOT, drawDot, drawRing } from '@/features/activity/map/way/dot'
import { guessedStroke, stroke, type WayLook } from '@/features/activity/map/way/lines/strokes'

// The places of the line in the stretch that is looked at, so that one of them can be taken.
export interface Handles {
  /** what the phone said there, all of it */
  recorded: Place[]
  points: { id: number; place: Place }[]
  /** the number of the one that is taken */
  chosen: number | null
}

export interface HandleDot {
  id: number
  x: number
  y: number
}

// px: closer than this to each other, points are only a thicker line
const LEAST_APART = 14
const POINT = { radius: 5.5, reach: 30 }

interface Shown {
  ink: MapInk
  /** where a finger holds the point that is taken */
  held: Place | null
  way: WayLook
  project: (place: Place) => { x: number; y: number } | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was recorded as a thin line, and the points over it. Answers those that can be seen and touched.
export function drawTaken(
  pen: CanvasRenderingContext2D,
  { recorded, points, chosen }: Handles,
  { ink, held, way: look, project }: Shown,
): { points: HandleDot[]; taken: HandleDot | null } {
  const path = new Path2D()
  for (const at of recorded.map(project)) if (at) path.lineTo(at.x, at.y)
  stroke(pen, path, { color: ink.wayQuiet, width: 1.5 })
  const dots = points.flatMap(({ id, place }) => {
    const at = project((id === chosen && held) || place)
    return at ? [{ id, x: at.x, y: at.y }] : []
  })
  const at = dots.findIndex(({ id }) => id === chosen)
  const taken = dots[at] ?? null
  if (held && taken) {
    // the way goes with the finger, straight to the points beside it
    const way = new Path2D()
    for (const { x, y } of dots.slice(Math.max(0, at - 1), at + 2)) way.lineTo(x, y)
    stroke(pen, way, guessedStroke('guess', look, ink.along[1]))
  }
  return { points: drawHandles(pen, dots, taken, ink), taken }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawHandles(
  pen: CanvasRenderingContext2D,
  dots: HandleDot[],
  chosen: HandleDot | null,
  ink: MapInk,
): HandleDot[] {
  const apart = dots.map((dot, i) => {
    const before = dots[i - 1]
    return before ? Math.hypot(dot.x - before.x, dot.y - before.y) : 0
  })
  const middle = [...apart].sort((one, other) => one - other)[Math.floor(apart.length / 2)] ?? 0
  const seen = middle >= LEAST_APART ? dots : []
  for (const at of seen) drawDot(pen, at, ink.way, POINT.radius)
  if (!chosen) return seen
  drawRing(pen, chosen, ink, POINT.reach)
  drawDot(pen, chosen, ink.along[1], DOT)
  return seen
}
