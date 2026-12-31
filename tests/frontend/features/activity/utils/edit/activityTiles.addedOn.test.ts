import type { Correction } from '@/shared/schemas/activity/activityTrack'
import type { ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { describe, expect } from 'vitest'
import { addedOn } from '@/frontend/features/activity/utils/edit/activitySaid'
import { bendableOf } from '@/frontend/features/activity/utils/edit/activityShape'
import { partBordersOf, ownTimeOf, tilesOf } from '@/frontend/features/activity/utils/edit/activityTiles'
import { activityParts } from '@/frontend/features/activity/utils/parts/activityParts'
import { momentsOf, activityWay } from '@/shared/calculations/activity/way/way'
import { withRoom } from '@/shared/calculations/activity/way/withRoom'
import { it as base } from '../../../../../plugins/it/editing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('own', { from: 29, to: 1030 })
  .extend('before', (): Correction => ({ from: 0, to: 29, is: 'gone', sure: true }))
  .extend(
    'shown',
    ({ gone, own }) =>
      (corrections: Correction[] = []): { way: ActivitySavedWay; tiles: ActivityTile[] } => {
        const fixes = withRoom(gone, corrections)
        const { track, at, jumps } = activityWay(fixes, corrections)
        if (!track) throw new Error('nothing is left')
        const parts = activityParts(fixes, { track, at, jumps }, corrections)
        const moments = momentsOf(fixes, corrections)
        return {
          way: { kind: 'foot', recordedAt: 0, moments, fixes, track, at, parts, raw: [] },
          tiles: tilesOf(parts, partBordersOf(parts, own), moments),
        }
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('addedOn, a part that was never recorded', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has room that nobody sees until then', ({ shown, own }) => {
    const { way, tiles } = shown()
    expect(ownTimeOf(way.fixes)).toEqual(own)
    expect([tiles.length, tiles[0]?.from, tiles.at(-1)?.to]).toEqual([6, 30, 1029])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['from', 0, 'a walk of five minutes before the first'],
    ['to', 6, 'one after the last'],
  ] as const)('comes at the end "%s", as tile %i: %s', ([side, i], { shown, own }) => {
    const ends = addedOn(shown().tiles, side, own) ?? { from: 0, to: 0 }
    const { tiles } = shown([{ ...ends, is: 'gone', sure: true }])
    expect(tiles.map(({ name }) => name).toSpliced(i, 1)).toEqual(['go', 'stop', 'go', 'pause', 'go', 'unsure'])
    expect(tiles[i]).toMatchObject({ name: 'go', ...ends })
    expect((tiles[i]?.ended ?? 0) - (tiles[i]?.began ?? 0)).toBeCloseTo(300)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is pulled away by its far end', ({ shown, before }) => {
    const { way, tiles } = shown([before])
    expect(tiles[0] && bendableOf(way, tiles, tiles[0], [])).toMatchObject({ isStart: true, isGuess: true })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('addedOn, where one can come', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is once on either side', ({ shown, own, before }) => {
    const { tiles } = shown([before])
    expect([addedOn(tiles, 'from', own), addedOn(tiles, 'to', own)]).toEqual([null, { from: 1030, to: 1059 }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not where the way was cut off', ({ shown, own }) => {
    const { tiles } = shown([{ from: 30, to: 129, is: 'break', sure: true }])
    expect(addedOn(tiles, 'from', own)).toBeNull()
  })
})
