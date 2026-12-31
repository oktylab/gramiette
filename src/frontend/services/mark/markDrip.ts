import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { eased, type MarkLine, lineTurned, strongAt, turnAt } from './markDrawing'
import { clamp } from '@/shared/utils/numbers'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markDrip(): MarkMove {
  const { letsGoS, hangsPx, fallsPx, gonePx } = MARK_MOVES.drip
  const [long, wide, open] = [new MarkSpring(1), new MarkSpring(1), new MarkSpring(1)]
  let [full, falling] = [0, 0]

  function drop(): MarkLine {
    const low = 6 + 9 * full
    const y = falling ? fallsPx + 60 * falling + 1500 * falling ** 2 : hangsPx + (fallsPx - hangsPx) * full ** 2
    const ends: MarkLine['ends'] = [MARK_DIAL.middle.x, y - 14 * Math.min(1, falling * 5), MARK_DIAL.middle.x, y]
    const alpha = Math.min(clamp(1 - (y - gonePx) / 60, 0, 1), full * 20)
    return { ends, top: low * (falling ? 0.55 : 0.9), low, alpha }
  }

  return {
    seconds: MARK_MOVES.drip.seconds,
    get goo() {
      return falling ? 7 : 7 + 4 * full
    },
    step: (at) => {
      falling = Math.max(0, at - letsGoS)
      full = eased(at / letsGoS)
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
      ...MARK_DIAL.sides.map((side) => {
        if (!side) return lineTurned({ turn: 0, long: long.at, wide: wide.at, alpha: 1 })
        const closed = 1 - open.at
        return lineTurned({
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
