import { describe, expect } from 'vitest'
import type { Correction } from '@/domain/activity'
import { bendableOf, lineOf } from '@/features/activity/edit/line/lineOf'
import { bordersOf, type Tile, tilesOf } from '@/features/activity/edit/tiles/tilesOf'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { ownOf } from '@/features/activity/edit/tiles/addedOn'
import { momentsOf } from '@/rules/activity/momentsOf'
import { partsOf } from '@/rules/activity/partsOf'
import { wayOf } from '@/rules/activity/wayOf'
import { it as base } from '../../../../plugins/it/editing'

/** `shown(corrections)`: the way as it is drawn, with its tiles */
const it = base.extend('shown', ({ gone }) => (corrections: Correction[] = []): { way: SavedWay; tiles: Tile[] } => {
  const read = wayOf(gone, corrections)
  if (!read.track) throw new Error('nothing is left')
  const parts = partsOf(gone, read, corrections)
  return {
    way: {
      kind: 'foot',
      recordedAt: 0,
      moments: momentsOf(gone, corrections),
      fixes: gone,
      track: read.track,
      at: read.at,
      parts,
      raw: [],
    },
    tiles: tilesOf(parts, bordersOf(parts, ownOf(gone)), momentsOf(gone, corrections)),
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('lineOf, the line of a part', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins where somebody put it, not where the phone saw it', ({ shown }) => {
    const put = { at: 100, lat: 0.001, lon: 0.002 }
    const { way, tiles } = shown([
      { from: 0, to: 99, is: 'break', sure: true },
      { from: 100, to: 199, is: 'straight', put, sure: true },
    ])
    const [, walk] = tiles
    const [begin] = walk ? lineOf(way, walk) : []
    expect([begin?.id, begin?.place.lat, begin?.place.lon]).toEqual([100, 0.001, 0.002])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('bendableOf, what can be bent', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a walk and a guess, but no stop and no pause', ({ shown }) => {
    const { way, tiles } = shown()
    const can = tiles.map((tile) => bendableOf(way, tiles, tile, []))
    expect(can.map((one) => !!one)).toEqual([true, false, true, false, true, true])
    expect([can[0]?.isStart, can[0]?.isEnd, can[2]?.isEnd, can[5]?.isGuess]).toEqual([true, false, true, true])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a place between both ends of a stop that was a walk', ({ shown }) => {
    const { way, tiles } = shown([{ from: 296, to: 600, is: 'gone', sure: true }])
    const stop = { is: 'go', name: 'go', from: 296, to: 600, began: 296, ended: 600 } as const
    expect(bendableOf(way, tiles, stop, [])?.line.length).toBeGreaterThan(2)
  })
})
