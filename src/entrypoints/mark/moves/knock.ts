import { eased } from '@/entrypoints/mark/curves'
import { strongAt, turnAt } from '@/entrypoints/mark/dial'
import { lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import { SIDES } from '@/entrypoints/mark/mark.const'
import type { Move, MoveKind } from './Move'

// Seconds: the outermost is lifted, falls on the row, and each swing after that takes so long.
const LIFTED = 0.45
const FALLS = 0.32
const SWING = 0.64
// How far each of them goes: the lift, the other side, and back once more.
const HOW_FAR = [1, 0.9, 0.38]
const DEGREES = 34

// The outermost is lifted and knocks on the row, and the one on the other side flies off.
export const knock: MoveKind = { seconds: 2.7, make }

function make(): Move {
  const [row, needle] = [new Spring(), new Spring(1)]
  let [out, swings] = [0, 0]

  return {
    goo: 8,
    step: (at) => {
      const since = at - LIFTED - FALLS
      const nth = since < 0 ? 0 : 1 + Math.floor(since / SWING)
      const far = HOW_FAR[nth] ?? 0
      const way = nth % 2 ? -1 : 1
      if (at < LIFTED) out = eased(at / LIFTED)
      else if (!nth) out = Math.cos((Math.PI / 2) * ((at - LIFTED) / FALLS))
      else out = way * far * Math.sin(Math.PI * ((since % SWING) / SWING))
      if (nth > swings) {
        const before = HOW_FAR[nth - 1] ?? 0
        row.speed += way * 75 * before
        needle.speed += 3.2 * before
      }
      swings = nth
      row.pull(0, 24, 0.22)
      needle.pull(1, 22, 0.2)
    },
    lines: () =>
      SIDES.map((side) => {
        const mine = Math.abs(side) === 3 && out * side > 0 ? Math.abs(out) : 0
        const fast = mine ? 1 - mine : 0
        const turn = turnAt(side) + (mine ? Math.sign(side) * DEGREES * mine : row.at * (1 - 0.12 * Math.abs(side)))
        if (!side) return lineOf({ turn, long: needle.at, wide: 2 - needle.at, alpha: 1, lag: row.at * 1.2 })
        // stretched while it falls, and as it is where it stands
        const long = 0.35 * fast * Math.min(1, mine * 4)
        return lineOf({ turn, long, wide: -0.4 * long, alpha: strongAt(side) + 0.4 * Math.sqrt(mine) })
      }),
  }
}
