import { bump, lineOf, SIDES, strongAt, turnAt } from '@/entrypoints/mark/drawing'
import { Spring } from '@/entrypoints/mark/Spring'
import type { Move, MoveKind } from './Move'

const HOLD = 170

const NEEDLE_HOLD = 51

function make(): Move {
  const row = [new Spring(), new Spring(), new Spring(), new Spring()]
  const pulledAt = (i: number): number => row[i]?.at ?? 0

  return {
    goo: 9,
    step: (at) => {
      const landing = 330 * bump(at, 0.3, 0.18) - 95 * bump(at, 0, 0.34)
      const forces = row.map(({ at: is, speed }, i) => {
        if (!i) return landing - 170 * is - 7 * speed + 2 * NEEDLE_HOLD * (pulledAt(1) - is)
        return -230 * is - 5.5 * speed + HOLD * (pulledAt(i - 1) - is) + HOLD * (pulledAt(i + 1) - is)
      })
      for (const [i, force] of forces.entries()) row[i]?.push(force)
    },
    lines: () =>
      SIDES.map((side) => {
        const pulled = pulledAt(Math.abs(side))
        if (!side)
          return lineOf({ turn: 0, long: 1 + 0.55 * pulled, wide: 1 - 0.95 * pulled, alpha: 1, up: -16 * pulled })
        return lineOf({
          turn: turnAt(side) + Math.sign(side) * 5 * pulled,
          long: 1.5 * pulled,
          wide: -0.3 * pulled,
          alpha: strongAt(side) + 0.9 * Math.max(0, pulled),
          up: 26 * pulled,
        })
      }),
  }
}

export const weight: MoveKind = { seconds: 1.7, make }
