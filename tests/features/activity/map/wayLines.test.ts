import { describe, expect, it } from 'vitest'
import { boundsOf, thinned, wayLines } from '@/features/activity/map/wayLines'

// one degree to the north is 111,195 m
const DEGREE = 111_195
const north = (metres: number[], after: number[] = []): { lat: number[]; lon: number[]; after: number[] } => ({
  lat: metres.map((m) => m / DEGREE),
  lon: metres.map(() => 0),
  after,
})
const metresOf = (places: { lat: number }[]): number[] => places.map(({ lat }) => Math.round(lat * DEGREE))

describe('wayLines', () => {
  it('draws one line for each piece and a gap over each break', () => {
    const lines = wayLines(north([0, 10, 20, 100, 110], [3]), { from: 0, to: 4 })
    expect(lines.map(({ places, isGap }) => [metresOf(places), isGap])).toEqual([
      [[0, 10, 20], false],
      [[100, 110], false],
      [[20, 100], true],
    ])
  })

  it('keeps to the stretch that was asked for', () => {
    const way = north([0, 10, 20, 100, 110], [3])
    expect(wayLines(way, { from: 0, to: 2 }).map(({ places }) => metresOf(places))).toEqual([[0, 10, 20]])
    // the break is at the first place of the stretch: nothing lies before it
    expect(wayLines(way, { from: 3, to: 4 }).map(({ places }) => metresOf(places))).toEqual([[100, 110]])
  })

  it('leaves out a piece of a single place', () => {
    const lines = wayLines(north([0, 10, 50], [2]), { from: 0, to: 2 })
    expect(lines.map(({ isGap }) => isGap)).toEqual([false, true])
  })
})

describe('thinned', () => {
  it('leaves out what is closer than 3 m, but never an end', () => {
    const [line] = thinned(wayLines(north([0, 1, 2, 3.1, 4, 5]), { from: 0, to: 5 }))
    expect(metresOf(line?.places ?? [])).toEqual([0, 3, 5])
  })

  it('draws a way of 100 km with about 1,500 places', () => {
    const steps = Array.from({ length: 10_001 }, (_, i) => i * 10)
    const [line] = thinned(wayLines(north(steps), { from: 0, to: 10_000 }))
    // 100,000 / 1,500 = 66.7 m apart, so every 7th place
    expect(line?.places).toHaveLength(1430)
    expect(metresOf(line?.places ?? []).at(-1)).toBe(100_000)
  })
})

describe('boundsOf', () => {
  it('is west, south, east and north', () => {
    expect(boundsOf({ lat: [38.71, 38.72, 38.7], lon: [-9.13, -9.12, -9.14] })).toEqual([-9.14, 38.7, -9.12, 38.72])
    expect(boundsOf({ lat: [], lon: [] })).toBeNull()
  })
})
