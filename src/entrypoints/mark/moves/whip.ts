import { clamp, mix } from '@/entrypoints/mark/curves'
import { strongAt, turnAt } from '@/entrypoints/mark/dial'
import { type Line, lineOf } from '@/entrypoints/mark/lineOf'
import { Spring } from '@/entrypoints/mark/Spring'
import { SIDES } from '@/entrypoints/mark/mark.const'
import type { Move, MoveKind } from './Move'

// Seconds: the lines are drawn in, the needle sets off, and it flings them out again.
const [PULL, COIL, BURST] = [0.22, 0.32, 0.7]

// The lines are drawn into the needle, it leans back, jumps, whips round, and flings them out; the next time the other way.
export const whip: MoveKind = { seconds: 1.9, make }

function make(): Move {
  const [spin, long, wide, up] = [new Spring(), new Spring(1), new Spring(1), new Spring()]
  const fan = SIDES.map((side) => ({ side, turn: new Spring(turnAt(side)) }))
  const open = (): number => clamp(((fan.at(-1)?.turn.at ?? 0) - (fan[0]?.turn.at ?? 0)) / (2 * turnAt(3)), 0, 1)

  function needle(at: number, round: number): void {
    // back and forth: after two rounds it is where it began
    const [from, side] = round % 2 ? [360, -1] : [0, 1]
    if (at < COIL) {
      spin.pull(from - 20 * side, 13, 1)
      long.pull(0.66, 21, 0.36)
      wide.pull(1.3, 19, 0.4)
      up.pull(-16, 15, 0.42)
      return
    }
    const isGone = at < BURST
    const fast = Math.min(1, Math.abs(spin.speed) / 1500)
    spin.pull(from + 360 * side, 12.5, 0.62)
    long.pull(isGone ? 1.06 : 1, 21, 0.36)
    wide.pull(isGone ? 1.42 - 0.25 * fast : 1, 19, 0.4)
    up.pull(isGone ? 26 : 0, isGone ? 13 : 17, 0.42)
  }
  function beside(at: number, side: number, turn: Spring): void {
    const far = Math.abs(side)
    if (at < PULL) turn.pull(turnAt(side) * 1.24, 17 - far, 0.6)
    else if (at < BURST + 0.032 * far) turn.pull(0, 25 - 1.5 * far, 0.9)
    else turn.pull(turnAt(side), 17.5 - 0.7 * far, 0.36)
  }
  function lineBeside(side: number, turn: Spring): Line {
    const away = clamp(Math.abs(turn.at) / Math.abs(turnAt(side)), 0, 1)
    const fast = Math.min(1, Math.abs(turn.speed) / 420)
    const inside = (1 - away) ** 1.4
    const swirl = clamp(spin.speed / 1000, -1.4, 1.4) * Math.abs(side) * away
    return lineOf({
      turn: turn.at - 1.6 * swirl,
      long: mix(0.32 * fast, long.at, inside),
      wide: mix(-0.22 * fast, 0.95 * wide.at, inside),
      alpha: mix(1, strongAt(side), away),
      lag: clamp(turn.speed / 38, -10, 10) + 2 * swirl,
      spin: spin.at,
      up: up.at * (1 + 0.12 * Math.abs(side)),
    })
  }

  return {
    get goo() {
      return 7 + 13 * Math.sin(Math.PI * open())
    },
    step: (at, round) => {
      needle(at, round)
      for (const { side, turn } of fan) beside(at, side, turn)
    },
    lines: () =>
      fan.map(({ side, turn }) =>
        side
          ? lineBeside(side, turn)
          : lineOf({ turn: 0, long: long.at, wide: wide.at, alpha: 1, spin: spin.at, up: up.at }),
      ),
  }
}
