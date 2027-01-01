import { ON_STREET, SMOOTH } from '@/shared/config/activity/smooth'
import type { XY } from '@/shared/calculations/activity/equations/Plane'
import type { Near, Streets } from './Streets'
import { apart, dot } from '@/shared/calculations/activity/equations/xy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Anchor {
  t: number
  at: XY
  drift: number
  isStop: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface On {
  near: Near
  sureness: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Guess {
  near: Near | null
  away: XY
  off: number
  cost: number
  links: { from: number; cost: number }[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Step {
  metres: number
  stays: number
  usual: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function onStreets(anchors: Anchor[], streets: Streets): (On | null)[] {
  const rows: Guess[][] = []
  for (const [i, anchor] of anchors.entries())
    rows.push(guessesAt(anchor, streets, { last: anchors[i - 1], before: rows[i - 1] }))
  let after = rows.at(-1)?.map(() => 0) ?? []
  const found: (On | null)[] = []
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i] ?? []
    found.push(
      surest(
        row,
        row.map(({ cost }, k) => cost + (after[k] ?? 0)),
      ),
    )
    after = backOver(row, after, rows[i - 1]?.length ?? 0)
  }
  return found.toReversed()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function guessesAt(
  anchor: Anchor,
  streets: Streets,
  { last, before }: { last: Anchor | undefined; before: Guess[] | undefined },
): Guess[] {
  const { reach, reachPerDrift, reachMost, free, leave, guesses } = ON_STREET
  const step = stepTo(anchor, last)
  const nowhere: Guess = { near: null, away: [0, 0], off: 0, cost: free, links: [] }
  if (before) nowhere.links = before.map(({ near }, from) => ({ from, cost: free + (near ? leave : 0) }))
  const around = streets.near(anchor.at, Math.min(reachMost, reach + anchor.drift * reachPerDrift), guesses)
  const row = [nowhere, ...around.map((near) => guessOn(near, anchor, { streets, before, step }))]
  if (before)
    for (const guess of row)
      guess.cost = Math.min(...guess.links.map(({ from, cost }) => (before[from]?.cost ?? 0) + cost))
  const least = Math.min(...row.map(({ cost }) => cost))
  for (const guess of row) guess.cost -= least
  return row
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stepTo(anchor: Anchor, last: Anchor | undefined): Step {
  const seconds = last ? Math.max(1, anchor.t - last.t) : 1
  const stays = Math.exp(-seconds / SMOOTH.driftFor)
  const usual = anchor.drift ** 2 * (1 - stays * stays) + SMOOTH.shake ** 2
  return { metres: last ? apart(anchor.at, last.at) : 0, stays, usual }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function guessOn(
  near: Near,
  { at, drift, isStop }: Anchor,
  { streets, before, step }: { streets: Streets; before: Guess[] | undefined; step: Step },
): Guess {
  const { beyond, stop, roomUsual, longer, longerM, enter, detour, detourFree } = ON_STREET
  const half = streets.halfWidth(near.street)
  const from: XY = [at[0] - near.foot[0], at[1] - near.foot[1]]
  const isPastItsEnd = (near.share <= 0 || near.share >= 1) && near.off > 1
  const away: XY = isPastItsEnd ? [from[0] / near.off, from[1] / near.off] : streets.leftOf(near.piece)
  const off = dot(from, away)
  const room = drift ** 2 + (half / 2) ** 2
  const outside = Math.max(0, near.off - half - beyond.drift * drift) ** 2 / beyond.spread
  const standsOff = isStop ? Math.min(stop.most, Math.max(0, near.off - half - stop.off) ** 2 / stop.spread) : 0
  const odd = outside + standsOff
  const fresh = off ** 2 / (2 * room) + Math.log(1 + room / roomUsual) / 2 + odd
  const links = (before ?? []).flatMap((guess, k) => {
    if (!guess.near) return [{ from: k, cost: enter + fresh }]
    const metres = streets.between(guess.near, near)
    if (metres > longer * step.metres + longerM) return []
    const same = step.stays * dot(guess.away, away)
    const left = room * (1 - same * same) + SMOOTH.shake ** 2
    const around = Math.max(0, Math.abs(metres - step.metres) - detourFree) / detour
    const cost = (off - same * guess.off) ** 2 / (2 * left) + Math.log(left / step.usual) / 2 + around + odd
    return [{ from: k, cost }]
  })
  return { near, away, off, cost: before ? Infinity : fresh, links }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function surest(row: Guess[], costs: number[]): On | null {
  const best = costs.indexOf(Math.min(...costs))
  const { near = null } = row[best] ?? {}
  if (!near) return null
  const others = costs.filter((_, k) => {
    const other = row[k]?.near
    return k !== best && (!other || apart(other.foot, near.foot) > ON_STREET.sameM)
  })
  const sureness = Math.tanh(Math.min(...others) - (costs[best] ?? 0))
  return sureness > ON_STREET.sureLeast ? { near, sureness } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function backOver(row: Guess[], after: number[], before: number): number[] {
  const costs = Array.from({ length: before }, () => Infinity)
  for (const [k, { links }] of row.entries())
    for (const { from, cost } of links) costs[from] = Math.min(costs[from] ?? Infinity, cost + (after[k] ?? 0))
  const least = Math.min(...costs)
  return costs.map((cost) => cost - least)
}
