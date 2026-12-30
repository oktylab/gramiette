import { clamp, mix } from '@/entrypoints/mark/curves'
import { strongAt, turnAt } from '@/entrypoints/mark/dial'
import { lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import { SIDES } from '@/entrypoints/mark/mark.const'
import type { Move, MoveKind } from './Move'

// Degrees to the side on which it closes.
const ASIDE = 27
// Seconds: it closes, sweeps over, and opens again; each line so much after the one before it.
const [SWEEPS, OPENS] = [0.62, 1.12]
const LATER = { closes: 0.035, sweeps: 0.03, opens: 0.045 }

// It closes to one side like a fan, sweeps over, and opens again; the next time from the other side.
export const fan: MoveKind = { seconds: 2.3, make }

function make(): Move {
  const row = SIDES.map((side) => ({ side, turn: new Spring(turnAt(side)) }))
  const open = (): number => clamp(((row.at(-1)?.turn.at ?? 0) - (row[0]?.turn.at ?? 0)) / (2 * turnAt(3)), 0, 1)

  function wanted(side: number, at: number, way: number): number {
    // the ones behind it, as it sweeps, come last
    const [before, behind] = [3 + side * way, 3 - side * way]
    if (at < LATER.closes * before) return turnAt(side)
    if (at < SWEEPS + LATER.sweeps * behind) return -ASIDE * way
    if (at < OPENS + LATER.opens * behind) return ASIDE * way
    return turnAt(side)
  }

  return {
    get goo() {
      return 7 + 9 * (1 - open())
    },
    step: (at, round) => {
      const strength = at < OPENS ? 12.5 : 14
      for (const { side, turn } of row)
        turn.pull(wanted(side, at, round % 2 ? -1 : 1), strength, at < OPENS ? 0.8 : 0.42)
    },
    lines: () =>
      row.map(({ side, turn: { at, speed } }) => {
        const [is, fast] = [side ? 0 : 1, Math.abs(speed)]
        return lineOf({
          turn: at,
          long: is + Math.min(0.4, fast / 700),
          wide: is - Math.min(0.3, fast / 900),
          alpha: mix(strongAt(side), 1, Math.min(0.6, fast / 300)),
          lag: clamp(speed / 32, -11, 11),
        })
      }),
  }
}
