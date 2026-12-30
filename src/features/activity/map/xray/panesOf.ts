import type { Place } from '@/rules/activity/distance'
import type { Pane } from './WindowPicture'

export interface Open {
  /** 0 to 1, for whatever stands before it, and because of a hill */
  all: number
  hill: number
}

const SHUT: Open = { all: 0, hill: 0 }

// Where a place is that lies beside the eye or behind it.
export const NOWHERE = 1000

export interface Spot {
  /** from -1 to 1 over the screen, as all of them */
  west: number
  east: number
  south: number
  north: number
}

interface Screen {
  /** px of the picture */
  width: number
  height: number
  /** px of glass on every side of the way */
  room: number
  /** three numbers for each place: from -1 to 1 over the screen and into it */
  pointsOf: (places: Place[]) => Float32Array
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The pieces of the way that something is before, each with how far it is open, and a box around those that follow each other.
export function panesOf(
  rows: Place[][],
  open: ReadonlyMap<Place, Open>,
  screen: Screen,
): { panes: Pane[]; spots: Spot[] } {
  const [panes, spots]: [Pane[], Spot[]] = [[], []]
  for (const row of rows) {
    if (!row.some((place) => open.has(place))) continue
    const points = screen.pointsOf(row)
    let spot: Spot | null = null
    for (const [i, place] of row.entries()) {
      // the last one, or the only one, is a piece without a length
      const next = Math.min(i + 1, row.length - 1)
      const pane = paneOf(points, [i, next], [open.get(place) ?? SHUT, open.get(row[next] ?? place) ?? SHUT], screen)
      if (!pane) {
        spot = null
        continue
      }
      panes.push(pane)
      if (!spot) spots.push((spot = { west: Infinity, east: -Infinity, south: Infinity, north: -Infinity }))
      widen(spot, pane, screen)
    }
  }
  return { panes, spots }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function paneOf(
  points: Float32Array,
  [i, next]: [number, number],
  [open, then]: [Open, Open],
  { width, height }: Screen,
): Pane | null {
  const [ax = 0, ay = 0, az = 0] = points.subarray(3 * i)
  const [bx = 0, by = 0, bz = 0] = points.subarray(3 * next)
  if ((!open.all && !then.all) || ax === NOWHERE || bx === NOWHERE) return null
  return {
    ends: [((ax + 1) / 2) * width, ((ay + 1) / 2) * height, ((bx + 1) / 2) * width, ((by + 1) / 2) * height],
    far: [(az + 1) / 2, (bz + 1) / 2, open.all, then.all],
    hill: [open.hill, then.hill],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function widen(spot: Spot, { ends: [ax, ay, bx, by] }: Pane, { width, height, room }: Screen): void {
  spot.west = Math.min(spot.west, (2 * (Math.min(ax, bx) - room)) / width - 1)
  spot.east = Math.max(spot.east, (2 * (Math.max(ax, bx) + room)) / width - 1)
  spot.south = Math.min(spot.south, (2 * (Math.min(ay, by) - room)) / height - 1)
  spot.north = Math.max(spot.north, (2 * (Math.max(ay, by) + room)) / height - 1)
}
