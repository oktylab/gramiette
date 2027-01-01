import { assert, describe, expect } from 'vitest'
import { mapHouseTiles } from '@/frontend/services/map/houses/MapHouseTiles'
import { houseShape, houseWalls } from '../../../../plugins/builders/houseShapes'
import { it as base } from '../../../../plugins/it/mapHouses'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('unit', 4096 / 2445.98)
  .extend('built', ({ kept, worker: _worker }) => async (...houses: Parameters<typeof kept>) => {
    const square = await kept(...houses)
    const tile = await mapHouseTiles.load(square, () => 0)
    return {
      square,
      tile,
      near: (part: number, level: number) => mapHouseTiles.loadPart(square, { part, level }, () => 0),
    }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the houses of a downloaded map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stand where they are, as large and as high as they are', async ({ built, unit }) => {
    const { tile, near } = await built([
      { rings: [houseWalls(100, 100, 50)], high: 10 },
      { rings: [houseWalls(1000, 2000, 100, 50)], high: 20 },
    ])
    assert(tile)
    const ground = 160
    const drawnOf = (part: number): typeof tile => {
      const { first = 0, count = 0 } = tile.parts.find((one) => one.part === part) ?? {}
      return { ...tile, order: tile.order.subarray(first, first + count) }
    }
    for (const [name, made] of [
      ['from afar', drawnOf(8 * 3 + 2)],
      ['from near', await near(8 * 3 + 2, 3)],
    ] as const) {
      assert(made)
      const { box: seen, roof } = houseShape(made, tile)
      expect.soft(seen.east[0], name).toBeCloseTo(1000 / unit, 0)
      expect.soft(seen.east[1], name).toBeCloseTo(1100 / unit, 0)
      expect.soft(seen.south[0], name).toBeCloseTo(2000 / unit, 0)
      expect.soft(seen.south[1], name).toBeCloseTo(2050 / unit, 0)
      expect.soft(seen.up[1], name).toBeCloseTo(ground + 20, 1)
      expect.soft(seen.up[0], `${name}, it goes into the ground`).toBeLessThan(ground - 5)
      expect.soft(Math.abs(roof) / ((100 / unit) * (50 / unit)), `${name}, one whole roof`).toBeCloseTo(1, 1)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leave their yards open, and have a usual height when none is known', async ({ built, unit }) => {
    const yard = houseWalls(1040, 2040, 120).toReversed()
    const { tile } = await built([{ rings: [houseWalls(1000, 2000, 200), yard] }])
    assert(tile)
    const { box: seen, roof } = houseShape(tile, tile)
    expect(Math.abs(roof) * unit * unit).toBeCloseTo(200 * 200 - 120 * 120, -2.5)
    expect(seen.up[1]).toBeCloseTo(160 + 6, 1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stand on a slope without a gap under them and without earth over them', async ({ built, unit }) => {
    const slope = (east: number): number => 100 + 400 * east
    const { square, tile } = await built([{ rings: [houseWalls(1000, 2000, 60)], high: 10 }], { ground: slope })
    assert(tile)
    const under = (east: number): number => 1.6 * slope(((square.x % 4) + east / tile.across) / 4)
    const points = houseShape(tile, tile).triangles.flat()
    for (const corner of [1000 / unit, 1060 / unit]) {
      const heights = points.filter(([east]) => Math.abs(east - corner) < 0.2).map(([, , up]) => up)
      expect.soft(Math.min(...heights), 'the foot').toBeLessThan(under(corner) - 5)
      expect.soft(Math.max(...heights), 'the roof').toBeGreaterThan(under(corner) + 2)
    }

    const isOnMound = (east: number, south: number): boolean => Math.hypot(east - 0.0732, south - 0.1343) < 0.0082
    const mound = (east: number, south: number): number => (isOnMound(east, south) ? 110 : 100)
    const { tile: wide } = await built([{ rings: [houseWalls(1000, 2000, 400)], high: 6 }], { ground: mound })
    assert(wide)
    expect(houseShape(wide, wide).box.up[1], 'a mound of 16 m under a house of 6 m').toBeGreaterThan(176 + 2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are drawn once when two tiles know them, and not at all where there are none', async ({ built }) => {
    const { tile: beside } = await built([{ rings: [houseWalls(-80, 2000, 60)], high: 10 }])
    expect(beside?.order, 'the tile to the west draws it').toHaveLength(0)
    const { tile: empty } = await built([])
    expect(empty?.order).toHaveLength(0)
  })
})
