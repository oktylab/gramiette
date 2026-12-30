import { ON_STREET, SMOOTH } from '@/config/smooth'
import { type Anchor, type On, onStreets } from './onStreets'
import type { XY } from './Plane'
import { type Moment, type Pull, smoothedBy } from './smoothedBy'
import { standing } from './standing'
import type { Near, Streets } from './Streets'
import { apart, dot } from './xy'

const AROUND = 3

const NEAR_M = 25

export interface Seen {
  t: number
  at: XY
  acc: number
  speed: number | null
  isFixed: boolean
}

export interface Smooth {
  line: XY[]
  isStanding: boolean[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function smoothed(seen: Seen[], streets: Streets | null): Smooth {
  const isStanding = standing(seen)
  const moments = seen.map(({ t, at, acc, isFixed }, i): Moment => ({
    t,
    at,
    drift: driftOf(acc),
    isStanding: !!isStanding[i],
    isFixed,
    pull: null,
  }))
  const line = streets ? withStreets(moments, streets) : smoothedBy(moments)
  return { line: together(line, isStanding), isStanding }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withStreets(moments: Moment[], streets: Streets): XY[] {
  let line = smoothedBy(moments)
  const places = anchorsOf(moments, line)
  const on = onStreets(
    places.map(({ anchor }) => anchor),
    streets,
  )
  for (const isAgain of [false, true]) {
    for (const [k, { i, moment }] of places.entries())
      moment.pull = moment.isStanding ? null : pullOf({ on, k, i, line, isAgain }, streets)
    line = smoothedBy(moments)
  }
  return line
}

const driftOf = (acc: number): number => Math.max(SMOOTH.driftLeast, Math.min(SMOOTH.driftMost, acc * SMOOTH.drift))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function anchorsOf(moments: Moment[], line: XY[]): Placed[] {
  const anchors: Placed[] = []
  for (const [i, moment] of moments.entries()) {
    const { t, drift, isStanding } = moment
    const at = line[i]
    const last = anchors.at(-1)?.anchor
    if (!at) break
    if (last && apart(last.at, at) < ON_STREET.every) {
      last.isStop ||= isStanding
      continue
    }
    anchors.push({ i, moment, anchor: { t, at, drift, isStop: isStanding } })
  }
  return anchors
}

interface Placed {
  i: number
  moment: Moment
  anchor: Anchor
}

interface Asked {
  on: (On | null)[]
  k: number
  i: number
  line: XY[]
  isAgain: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pullOf({ on, k, i, line, isAgain }: Asked, streets: Streets): Pull | null {
  const [is, at, from, to] = [
    on[k],
    line[i],
    line[Math.max(0, i - AROUND)],
    line[Math.min(line.length - 1, i + AROUND)],
  ]
  if (!is || !at || !from || !to) return null
  const near = isAgain ? (nearestOf(streets.near(at, NEAR_M), [on[k - 1], is, on[k + 1]]) ?? is.near) : is.near
  const left = streets.leftOf(near.piece)
  const isPath = streets.isPath(near.street)
  const way = Math.sign(-dot([to[0] - from[0], to[1] - from[1]], [-left[1], left[0]])) || 1
  return {
    foot: near.foot,
    left,
    beside: way * streets.halfWidth(near.street) * (isPath ? ON_STREET.sidePath / ON_STREET.side : 1),
    map: isPath ? ON_STREET.mapPath : ON_STREET.map,
    sureness: is.sureness,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nearestOf(around: Near[], on: (On | null | undefined)[]): Near | undefined {
  const streets = new Set(on.map((one) => one?.near.street))
  return around.find(({ street }) => streets.has(street))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function together(line: XY[], isStanding: boolean[]): XY[] {
  const made = [...line]
  for (let from = 0; from < line.length; from++) {
    if (!isStanding[from]) continue
    let to = from
    while (isStanding[to + 1]) to++
    const all = line.slice(from, to + 1)
    const middle: XY = [
      all.reduce((sum, [x]) => sum + x, 0) / all.length,
      all.reduce((sum, [, y]) => sum + y, 0) / all.length,
    ]
    made.fill(middle, from, to + 1)
    from = to
  }
  return made
}
