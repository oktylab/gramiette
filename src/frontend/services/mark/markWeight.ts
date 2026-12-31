import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { bump, lineTurned, strongAt, turnAt } from './markDrawing'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markWeight(): MarkMove {
  const { hold, needleHold } = MARK_MOVES.weight
  const row = [new MarkSpring(), new MarkSpring(), new MarkSpring(), new MarkSpring()]
  const pulledAt = (i: number): number => row[i]?.at ?? 0

  return {
    seconds: MARK_MOVES.weight.seconds,
    goo: 9,
    step: (at) => {
      const landing = 330 * bump(at, 0.3, 0.18) - 95 * bump(at, 0, 0.34)
      const forces = row.map(({ at: is, speed }, i) => {
        if (!i) return landing - 170 * is - 7 * speed + 2 * needleHold * (pulledAt(1) - is)
        return -230 * is - 5.5 * speed + hold * (pulledAt(i - 1) - is) + hold * (pulledAt(i + 1) - is)
      })
      for (const [i, force] of forces.entries()) row[i]?.push(force)
    },
    lines: () =>
      MARK_DIAL.sides.map((side) => {
        const pulled = pulledAt(Math.abs(side))
        if (!side)
          return lineTurned({ turn: 0, long: 1 + 0.55 * pulled, wide: 1 - 0.95 * pulled, alpha: 1, up: -16 * pulled })
        return lineTurned({
          turn: turnAt(side) + Math.sign(side) * 5 * pulled,
          long: 1.5 * pulled,
          wide: -0.3 * pulled,
          alpha: strongAt(side) + 0.9 * Math.max(0, pulled),
          up: 26 * pulled,
        })
      }),
  }
}
