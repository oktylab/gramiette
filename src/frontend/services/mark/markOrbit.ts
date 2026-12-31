import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { bump, eased, inRadians, type MarkLine, lineTurned, mix, strongAt, turnAt } from './markDrawing'
import { clamp } from '@/shared/utils/numbers'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markOrbit(): MarkMove {
  const { outPx, inPx, leanPx, leaveS, homeS, turnsS } = MARK_MOVES.orbit
  const { sides, middle } = MARK_DIAL
  const row = sides.map((side) => ({ side, away: new MarkSpring() }))
  let turned = 0

  function line(side: number, away: number): MarkLine {
    const is = side ? 0 : 1 - away
    const home = lineTurned({ turn: turnAt(side), long: is, wide: is, alpha: 1 })
    const angle = inRadians((side * 360) / sides.length + turned)
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const round = [outPx * sin, -outPx * cos, inPx * sin - leanPx * cos, -inPx * cos - leanPx * sin]
    const [x1, y1, x2, y2] = home.ends
    const to = (value: number, i: number, from: number): number => mix(value, from + (round[i] ?? 0), away)
    return {
      ...home,
      ends: [to(x1, 0, middle.x), to(y1, 1, middle.y), to(x2, 2, middle.x), to(y2, 3, middle.y)],
      alpha: clamp(mix(strongAt(side), 0.35 + (0.65 * (side + 4)) / 7, clamp(away, 0, 1)), 0, 1),
    }
  }

  return {
    seconds: MARK_MOVES.orbit.seconds,
    get goo() {
      return 7 + 6 * bump(row[3]?.away.at ?? 0, 0, 1)
    },
    step: (at) => {
      turned = 720 * eased((at - 0.1) / turnsS)
      for (const [i, { away }] of row.entries()) {
        const isAway = at > leaveS + 0.03 * i && at < homeS + 0.05 * i
        away.pull(isAway ? 1 : 0, 12, at < homeS ? 0.75 : 0.5)
      }
    },
    lines: () => row.map(({ side, away }) => line(side, away.at)),
  }
}
