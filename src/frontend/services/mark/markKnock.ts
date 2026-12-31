import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { eased, lineTurned, strongAt, turnAt } from './markDrawing'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markKnock(): MarkMove {
  const { liftedS, fallsS, swingS, howFar, degrees } = MARK_MOVES.knock
  const [row, needle] = [new MarkSpring(), new MarkSpring(1)]
  let [out, swings] = [0, 0]

  return {
    seconds: MARK_MOVES.knock.seconds,
    goo: 8,
    step: (at) => {
      const since = at - liftedS - fallsS
      const nth = since < 0 ? 0 : 1 + Math.floor(since / swingS)
      const far = howFar[nth] ?? 0
      const way = nth % 2 ? -1 : 1
      if (at < liftedS) out = eased(at / liftedS)
      else if (!nth) out = Math.cos((Math.PI / 2) * ((at - liftedS) / fallsS))
      else out = way * far * Math.sin(Math.PI * ((since % swingS) / swingS))
      if (nth > swings) {
        const before = howFar[nth - 1] ?? 0
        row.speed += way * 75 * before
        needle.speed += 3.2 * before
      }
      swings = nth
      row.pull(0, 24, 0.22)
      needle.pull(1, 22, 0.2)
    },
    lines: () =>
      MARK_DIAL.sides.map((side) => {
        const mine = Math.abs(side) === 3 && out * side > 0 ? Math.abs(out) : 0
        const fast = mine ? 1 - mine : 0
        const turn = turnAt(side) + (mine ? Math.sign(side) * degrees * mine : row.at * (1 - 0.12 * Math.abs(side)))
        if (!side) return lineTurned({ turn, long: needle.at, wide: 2 - needle.at, alpha: 1, lag: row.at * 1.2 })
        const long = 0.35 * fast * Math.min(1, mine * 4)
        return lineTurned({ turn, long, wide: -0.4 * long, alpha: strongAt(side) + 0.4 * Math.sqrt(mine) })
      }),
  }
}
