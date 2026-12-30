import { eased } from '@/entrypoints/mark/curves'
import { strongAt, turnAt } from '@/entrypoints/mark/dial'
import { lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import { SIDES } from '@/entrypoints/mark/mark.const'
import type { Move, MoveKind } from './Move'

// Seconds: it crouches until it leaps, is in the air for so long, and lies flat for a moment where it lands.
const LEAPS = 0.3
const AIR = 0.52
const FLAT = 0.09
const LANDS = LEAPS + AIR
const HIGH = 125

// The needle crouches and leaps with a somersault, and where it lands the lines are thrown up.
export const somersault: MoveKind = { seconds: 1.9, make }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function make(): Move {
  const [long, wide] = [new Spring(1), new Spring(1)]
  // from the needle to the outside: both sides do the same. `isHit`: the landing has reached it in this round
  const row = SIDES.filter((side) => side > 0).map((far) => ({ far, up: new Spring(), isHit: false }))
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
    goo: 8,
    step: (at, round) => {
      const air = (at - LEAPS) / AIR
      high = air > 0 && air < 1 ? HIGH * 4 * air * (1 - air) : 0
      spin = 360 * eased(air) * (round % 2 ? -1 : 1)
      needle(air)
      for (const line of row) {
        const isReached = at > LANDS + 0.045 * line.far
        if (isReached && !line.isHit) line.up.speed += 620 - 90 * line.far
        line.isHit = isReached
        line.up.pull(0, 14, 0.3)
      }
    },
    lines: () =>
      SIDES.map((side) => {
        const { at, speed } = row[Math.abs(side) - 1]?.up ?? new Spring()
        // what is not as long as it was stands on the same ground
        const jump = high - 100 * (1 - long.at)
        if (!side) return lineOf({ turn: 0, long: long.at, wide: wide.at, alpha: 1, spin, jump })
        return lineOf({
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
// How long and how wide the needle wants to be: stretched while it is fast, flat where it lands.
function shapeAt(air: number): [number, number] {
  if (air < 1) return [1 + 0.25 * Math.abs(1 - 2 * air), 0.85]
  return air < 1 + FLAT / AIR ? [0.45, 1.65] : [1, 1]
}
