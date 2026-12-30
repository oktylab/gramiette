import { clamp, lineOf, needleAt, strongAt, turnAt } from '@/entrypoints/mark/drawing'
import type { Move, MoveKind } from './Move'
import { Roller } from './Roller'

const EACH = 1.15

const LINES = 2

function make(): Move {
  const roller = new Roller()
  let turned = 0
  return {
    goo: 9,
    step: (at, round) => {
      const lines = at / EACH
      turned = round * LINES + lines - Math.sin(2 * Math.PI * lines) / (2 * Math.PI)
      roller.step(turned, needleAt, [17, 0.36])
    },
    lines: () =>
      roller.lines(turned, (place, needle) => {
        const over = needle.at - needleAt(place)
        return lineOf({
          turn: turnAt(place),
          long: Math.max(-0.05, needle.at),
          wide: needleAt(place) - 0.9 * over,
          alpha: strongAt(place),
          lag: clamp(over * 10, -7, 7),
        })
      }),
  }
}

export const pour: MoveKind = { seconds: LINES * EACH, make }
