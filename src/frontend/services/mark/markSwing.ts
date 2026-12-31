import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { bump, lineTurned, mix, strongAt, turnAt } from './markDrawing'
import { clamp } from '@/shared/utils/numbers'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markSwing(): MarkMove {
  const [top, low, long] = [new MarkSpring(), new MarkSpring(), new MarkSpring(1)]
  const beside = MARK_DIAL.sides.map((side) => ({ side, turn: new MarkSpring(), pulled: new MarkSpring() }))

  return {
    seconds: MARK_MOVES.swing.seconds,
    get goo() {
      return 7 + 9 * Math.min(1, Math.abs(top.speed) / 160)
    },
    step: (at) => {
      top.push(-46 * top.at - 2.5 * top.speed - 560 * bump(at, 0, 0.28) + 2050 * bump(at, 0.28, 0.24))
      low.pull(top.at, 14, 0.36)
      long.pull(1 + Math.min(0.24, Math.abs(top.speed) / 1000), 18, 0.38)
      for (const { side, turn, pulled } of beside) {
        const near = Math.exp(-(((turnAt(side) + turn.at - top.at) / 7.5) ** 2))
        turn.push(-300 * turn.at - 11 * turn.speed + 11 * near * top.speed)
        pulled.pull(near * Math.min(1, Math.abs(top.speed) / 60), 24, 0.5)
      }
    },
    lines: () =>
      beside.map(({ side, turn, pulled }) => {
        if (!side) {
          return lineTurned({
            turn: top.at,
            long: long.at,
            wide: 1 - 1.1 * (long.at - 1),
            alpha: 1,
            lag: top.at - low.at,
          })
        }
        return lineTurned({
          turn: turnAt(side) + turn.at,
          long: 0.75 * Math.max(-0.05, pulled.at),
          wide: 0.35 * Math.max(0, pulled.at),
          alpha: mix(strongAt(side), 1, clamp(pulled.at * 1.4, 0, 1)),
          lag: clamp(turn.speed / 45, -5, 5),
        })
      }),
  }
}
