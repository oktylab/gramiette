import { clamp, eased } from '@/entrypoints/mark/curves'
import { strongAt, turnAt } from '@/entrypoints/mark/dial'
import { type Line, lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import { MIDDLE, SIDES } from '@/entrypoints/mark/mark.const'
import type { Move, MoveKind } from './Move'

// Seconds until the drop lets go, and where that is; it is gone a little further down.
const LETS_GO = 0.78
const [HANGS, FALLS, GONE] = [188, 234, 330]

// A drop gathers at the end of the needle, lets go and falls, and the needle springs back.
export const drip: MoveKind = { seconds: 1.9, make }

function make(): Move {
  const [long, wide, open] = [new Spring(1), new Spring(1), new Spring(1)]
  let [full, falling] = [0, 0]

  function drop(): Line {
    const low = 6 + 9 * full
    const y = falling ? FALLS + 60 * falling + 1500 * falling ** 2 : HANGS + (FALLS - HANGS) * full ** 2
    const ends: Line['ends'] = [MIDDLE.x, y - 14 * Math.min(1, falling * 5), MIDDLE.x, y]
    // before anything has gathered there is none
    const alpha = Math.min(clamp(1 - (y - GONE) / 60, 0, 1), full * 20)
    return { ends, top: low * (falling ? 0.55 : 0.9), low, alpha }
  }

  return {
    get goo() {
      return falling ? 7 : 7 + 4 * full
    },
    step: (at) => {
      falling = Math.max(0, at - LETS_GO)
      full = eased(at / LETS_GO)
      if (falling) {
        long.pull(1, 20, 0.2)
        wide.pull(1, 18, 0.25)
        open.pull(1, 17, 0.25)
        return
      }
      long.pull(1 + 0.42 * full ** 2, 25, 1)
      wide.pull(1 - 0.35 * full, 25, 1)
      open.pull(1 - 0.09 * full, 25, 1)
    },
    lines: () => [
      ...SIDES.map((side) => {
        if (!side) return lineOf({ turn: 0, long: long.at, wide: wide.at, alpha: 1 })
        const closed = 1 - open.at
        return lineOf({
          turn: turnAt(side) * open.at,
          long: 0.9 * closed,
          wide: 0,
          alpha: strongAt(side),
          up: -50 * closed,
        })
      }),
      drop(),
    ],
  }
}
