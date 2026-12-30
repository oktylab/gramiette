import { bump, clamp, eased, mix } from '@/entrypoints/mark/curves'
import { strongAt, turnAt } from '@/entrypoints/mark/dial'
import { type Line, lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import { MIDDLE, SIDES } from '@/entrypoints/mark/mark.const'
import type { Move, MoveKind } from './Move'

// The circle, and by how much a line leans in it.
const [OUT, IN, LEAN] = [82, 48, 9]
// Seconds: when they leave, when they come home, and how long the circle turns.
const [LEAVE, HOME, TURNS] = [0.05, 1.35, 1.65]

// They let go of the dial, run round in a circle, and find their places again.
export const orbit: MoveKind = { seconds: 2.6, make }

function make(): Move {
  const row = SIDES.map((side) => ({ side, away: new Spring() }))
  let turned = 0

  function line(side: number, away: number): Line {
    const is = side ? 0 : 1 - away
    const home = lineOf({ turn: turnAt(side), long: is, wide: is, alpha: 1 })
    const angle = ((side * 360) / SIDES.length + turned) * (Math.PI / 180)
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const round = [OUT * sin, -OUT * cos, IN * sin - LEAN * cos, -IN * cos - LEAN * sin]
    const [x1, y1, x2, y2] = home.ends
    const to = (value: number, i: number, middle: number): number => mix(value, middle + (round[i] ?? 0), away)
    return {
      ...home,
      ends: [to(x1, 0, MIDDLE.x), to(y1, 1, MIDDLE.y), to(x2, 2, MIDDLE.x), to(y2, 3, MIDDLE.y)],
      alpha: clamp(mix(strongAt(side), 0.35 + (0.65 * (side + 4)) / 7, clamp(away, 0, 1)), 0, 1),
    }
  }

  return {
    get goo() {
      return 7 + 6 * bump(row[3]?.away.at ?? 0, 0, 1)
    },
    step: (at) => {
      turned = 720 * eased((at - 0.1) / TURNS)
      for (const [i, { away }] of row.entries()) {
        const isAway = at > LEAVE + 0.03 * i && at < HOME + 0.05 * i
        away.pull(isAway ? 1 : 0, 12, at < HOME ? 0.75 : 0.5)
      }
    },
    lines: () => row.map(({ side, away }) => line(side, away.at)),
  }
}
