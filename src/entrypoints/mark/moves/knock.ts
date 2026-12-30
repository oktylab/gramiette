import { eased, lineOf, SIDES, strongAt, turnAt } from '@/entrypoints/mark/drawing'
import { Spring } from '@/entrypoints/mark/Spring'
import type { Move, MoveKind } from './Move'

const LIFTED = 0.45

const FALLS = 0.32

const SWING = 0.64

const HOW_FAR = [1, 0.9, 0.38]

const DEGREES = 34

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
        const long = 0.35 * fast * Math.min(1, mine * 4)
        return lineOf({ turn, long, wide: -0.4 * long, alpha: strongAt(side) + 0.4 * Math.sqrt(mine) })
      }),
  }
}

export const knock: MoveKind = { seconds: 2.7, make }
