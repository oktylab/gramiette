import { MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { lineTurned, needleAt, strongAt, turnAt } from './markDrawing'
import { clamp } from '@/shared/utils/numbers'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'
import { MarkRoller } from './MarkRoller'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markWheel(): MarkMove {
  const { farLines, backS } = MARK_MOVES.wheel
  const [dial, roller] = [new MarkSpring(), new MarkRoller()]
  return {
    seconds: MARK_MOVES.wheel.seconds,
    get goo() {
      return 7 + 4 * Math.min(1, Math.abs(dial.speed) / 14)
    },
    step: (at, round) => {
      if (at < backS) dial.pull(round * farLines - 0.7, 12, 0.9)
      else dial.pull((round + 1) * farLines, 6.2, 0.52)
      const fast = Math.min(1, Math.abs(dial.speed) / 18)
      roller.step(dial.at, (place) => needleAt(place, 1 + 0.5 * fast) * (1 - 0.1 * fast), [30, 0.42])
    },
    lines: () =>
      roller.lines(dial.at, (place, needle) =>
        lineTurned({
          turn: turnAt(place),
          long: needle.at,
          wide: needle.at - 0.03 * clamp(needle.speed, -8, 8),
          alpha: strongAt(place),
          lag: clamp(-dial.speed * 0.45, -6, 6),
        }),
      ),
  }
}
