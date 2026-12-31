import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { lineTurned, mix, openShare, strongAt, turnAt } from './markDrawing'
import { clamp } from '@/shared/utils/numbers'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markFan(): MarkMove {
  const { asideDegrees, sweepsS, opensS, laterS } = MARK_MOVES.fan
  const row = MARK_DIAL.sides.map((side) => ({ side, turn: new MarkSpring(turnAt(side)) }))

  function wanted(side: number, at: number, way: number): number {
    const [before, behind] = [3 + side * way, 3 - side * way]
    if (at < laterS.closes * before) return turnAt(side)
    if (at < sweepsS + laterS.sweeps * behind) return -asideDegrees * way
    if (at < opensS + laterS.opens * behind) return asideDegrees * way
    return turnAt(side)
  }

  return {
    seconds: MARK_MOVES.fan.seconds,
    get goo() {
      return 7 + 9 * (1 - openShare(row))
    },
    step: (at, round) => {
      const strength = at < opensS ? 12.5 : 14
      for (const { side, turn } of row)
        turn.pull(wanted(side, at, round % 2 ? -1 : 1), strength, at < opensS ? 0.8 : 0.42)
    },
    lines: () =>
      row.map(({ side, turn: { at, speed } }) => {
        const [is, fast] = [side ? 0 : 1, Math.abs(speed)]
        return lineTurned({
          turn: at,
          long: is + Math.min(0.4, fast / 700),
          wide: is - Math.min(0.3, fast / 900),
          alpha: mix(strongAt(side), 1, Math.min(0.6, fast / 300)),
          lag: clamp(speed / 32, -11, 11),
        })
      }),
  }
}
