import { MARK_DIAL, MARK_MOVES } from '@/frontend/config/mark/markMotion'
import { eased, lineTurned, mix, needleAt, strongAt, turnAt } from './markDrawing'
import { clamp } from '@/shared/utils/numbers'
import { MarkSpring } from './MarkSpring'
import type { MarkMove } from './markMove'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function markWave(): MarkMove {
  const { farLines, runsS } = MARK_MOVES.wave
  const row = MARK_DIAL.sides.map((side) => ({ side, lifted: new MarkSpring() }))
  return {
    seconds: MARK_MOVES.wave.seconds,
    goo: 8,
    step: (at, round) => {
      const crest = mix(-farLines, farLines, eased(at / runsS)) * (round % 2 ? -1 : 1)
      for (const { side, lifted } of row) lifted.pull(at < runsS ? needleAt(side - crest, 1.9) : 0, 19, 0.3)
    },
    lines: () =>
      row.map(({ side, lifted: { at, speed } }) => {
        const up = 40 * at
        if (!side) return lineTurned({ turn: 0, long: 1 + 0.1 * at, wide: 1 - 0.2 * at, alpha: 1, up })
        return lineTurned({
          turn: turnAt(side),
          long: 0.85 * at,
          wide: 0.3 * at,
          alpha: mix(strongAt(side), 1, clamp(at, 0, 1)),
          up,
          lag: clamp(-speed * 0.35, -5, 5),
        })
      }),
  }
}
