import { clamp } from '@/entrypoints/mark/curves'
import { needleAt, strongAt, turnAt } from '@/entrypoints/mark/dial'
import { lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import type { Move, MoveKind } from './Move'
import { Roller } from './Roller'

// How many places it runs in one round, and how long it is drawn back before.
const FAR = 5
const BACK = 0.28

// The dial is spun like a wheel, runs out, and bounces back into its place.
export const wheel: MoveKind = { seconds: 2.2, make }

function make(): Move {
  const [dial, roller] = [new Spring(), new Roller()]
  return {
    get goo() {
      return 7 + 4 * Math.min(1, Math.abs(dial.speed) / 14)
    },
    step: (at, round) => {
      if (at < BACK) dial.pull(round * FAR - 0.7, 12, 0.9)
      else dial.pull((round + 1) * FAR, 6.2, 0.52)
      const fast = Math.min(1, Math.abs(dial.speed) / 18)
      roller.step(dial.at, (place) => needleAt(place, 1 + 0.5 * fast) * (1 - 0.1 * fast), [30, 0.42])
    },
    lines: () =>
      roller.lines(dial.at, (place, needle) =>
        lineOf({
          turn: turnAt(place),
          long: needle.at,
          wide: needle.at - 0.03 * clamp(needle.speed, -8, 8),
          alpha: strongAt(place),
          lag: clamp(-dial.speed * 0.45, -6, 6),
        }),
      ),
  }
}
