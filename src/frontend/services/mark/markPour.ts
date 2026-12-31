import { MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { lineTurned, needleAt, strongAt, turnAt } from './markDrawing'
import { clamp } from '@/shared/utils/numbers'
import type { MarkMove } from './markMove'
import { MarkRoller } from './MarkRoller'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markPour(): MarkMove {
  const { lines, eachS } = MARK_MOVES.pour
  const roller = new MarkRoller()
  let turned = 0
  return {
    seconds: MARK_MOVES.pour.seconds,
    goo: 9,
    step: (at, round) => {
      const gone = at / eachS
      turned = round * lines + gone - Math.sin(2 * Math.PI * gone) / (2 * Math.PI)
      roller.step(turned, needleAt, [17, 0.36])
    },
    lines: () =>
      roller.lines(turned, (place, needle) => {
        const over = needle.at - needleAt(place)
        return lineTurned({
          turn: turnAt(place),
          long: Math.max(-0.05, needle.at),
          wide: needleAt(place) - 0.9 * over,
          alpha: strongAt(place),
          lag: clamp(over * 10, -7, 7),
        })
      }),
  }
}
