import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { eased, lineTurned, strongAt, turnAt } from './markDrawing'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markSomersault(): MarkMove {
  const { leapsS, airS, highPx } = MARK_MOVES.somersault
  const [long, wide] = [new MarkSpring(1), new MarkSpring(1)]
  const row = MARK_DIAL.sides.filter((side) => side > 0).map((far) => ({ far, up: new MarkSpring(), isHit: false }))
  let [spin, high] = [0, 0]

  function needle(air: number): void {
    if (air <= 0) {
      long.pull(0.5, 14, 0.9)
      wide.pull(1.55, 14, 0.9)
      return
    }
    const [length, width] = shapeAt(air)
    long.pull(length, 26, 0.34)
    wide.pull(width, 26, 0.36)
  }

  return {
    seconds: MARK_MOVES.somersault.seconds,
    goo: 8,
    step: (at, round) => {
      const air = (at - leapsS) / airS
      high = air > 0 && air < 1 ? highPx * 4 * air * (1 - air) : 0
      spin = 360 * eased(air) * (round % 2 ? -1 : 1)
      needle(air)
      for (const line of row) {
        const isReached = at > leapsS + airS + 0.045 * line.far
        if (isReached && !line.isHit) line.up.speed += 620 - 90 * line.far
        line.isHit = isReached
        line.up.pull(0, 14, 0.3)
      }
    },
    lines: () =>
      MARK_DIAL.sides.map((side) => {
        const { at, speed } = row[Math.abs(side) - 1]?.up ?? new MarkSpring()
        const jump = high - 100 * (1 - long.at)
        if (!side) return lineTurned({ turn: 0, long: long.at, wide: wide.at, alpha: 1, spin, jump })
        return lineTurned({
          turn: turnAt(side) + Math.sign(side) * 0.05 * at,
          long: Math.min(0.4, Math.abs(speed) / 1400),
          wide: -Math.min(0.2, Math.abs(speed) / 2500),
          alpha: strongAt(side) + Math.abs(at) / 60,
          up: at,
        })
      }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function shapeAt(air: number): [number, number] {
  const { flatS, airS } = MARK_MOVES.somersault
  if (air < 1) return [1 + 0.25 * Math.abs(1 - 2 * air), 0.85]
  return air < 1 + flatS / airS ? [0.45, 1.65] : [1, 1]
}
