import { clamp, eased, mix } from '@/entrypoints/mark/curves'
import { needleAt, strongAt, turnAt } from '@/entrypoints/mark/dial'
import { lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import { SIDES } from '@/entrypoints/mark/mark.const'
import type { Move, MoveKind } from './Move'

// Places beside the needle where the wave comes from and goes to, and the seconds it takes.
const FAR = 5.5
const RUNS = 0.85

// The lines jump up one after the other, from side to side, and the next time back.
export const wave: MoveKind = { seconds: 1.5, make }

function make(): Move {
  const row = SIDES.map((side) => ({ side, lifted: new Spring() }))
  return {
    goo: 8,
    step: (at, round) => {
      const crest = mix(-FAR, FAR, eased(at / RUNS)) * (round % 2 ? -1 : 1)
      for (const { side, lifted } of row) lifted.pull(at < RUNS ? needleAt(side - crest, 1.9) : 0, 19, 0.3)
    },
    lines: () =>
      row.map(({ side, lifted: { at, speed } }) => {
        const up = 40 * at
        if (!side) return lineOf({ turn: 0, long: 1 + 0.1 * at, wide: 1 - 0.2 * at, alpha: 1, up })
        return lineOf({
          turn: turnAt(side),
          long: 0.85 * at,
          wide: 0.3 * at,
          alpha: mix(strongAt(side), 1, clamp(at, 0, 1)),
          up,
          lag: clamp(-speed * 0.35, -5, 5),
        })
      }),
  }
}
