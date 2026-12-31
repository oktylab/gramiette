import { describe, expect, it as base } from 'vitest'
import type { MarkMove } from '@/frontend/services/mark/markMove'
import { markMoves } from '@/frontend/services/mark/markMoves'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('mark', () => [
    [27, 82, 40, 110],
    [57, 70, 66, 100],
    [88, 63, 93, 93],
    [128, 68, 128, 191],
    [168, 63, 163, 93],
    [199, 70, 190, 100],
    [229, 82, 216, 110],
  ])
  .extend('ends', () => (make: () => MarkMove): number[][][] => {
    const move = make()
    const steps = Math.round(move.seconds * 480)
    const seen = (): number[] =>
      move
        .lines()
        .filter(({ alpha }) => alpha > 0.3)
        .map(({ ends }) => ends)
        .sort(([one = 0], [other = 0]) => one - other)
        .flat()
    return [0, 1, 2, 3].map((round) => {
      for (let i = round ? 1 : 0; i < steps; i++) move.step(i / 480, round)
      const before = seen()
      move.step(0, round + 1)
      return [before, seen()]
    })
  })
  .extend('play', () => (make: () => MarkMove, rounds: number): number[][] => {
    const move = make()
    const steps = Math.round(move.seconds * 480)
    for (let round = 0; round < rounds; round++) for (let i = 0; i < steps; i++) move.step(i / 480, round)
    const seen = move.lines().filter(({ alpha }) => alpha > 0.3)
    return seen.map(({ ends }) => ends).sort(([one = 0], [other = 0]) => one - other)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe.each(Object.values(markMoves()))('moves, each of them (%#)', (make) => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([0, 1, 2, 3, 20])('is the mark after %i rounds', (rounds, { mark, play }) => {
    const lines = play(make, rounds)
    expect(lines).toHaveLength(7)
    const off = lines.flatMap((ends, i) => ends.map((value, k) => Math.abs(value - (mark[i]?.[k] ?? 0))))
    expect(Math.max(...off)).toBeLessThan(6)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes into the next round without a jump', ({ ends }) => {
    const far = ends(make).flatMap(([before = [], after = []]) =>
      after.map((value, i) => Math.abs(value - (before[i] ?? 0))),
    )
    expect(Math.max(...far)).toBeLessThan(6)
  })
})
