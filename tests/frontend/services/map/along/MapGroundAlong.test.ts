import { describe, expect } from 'vitest'
import { MapGroundAlong } from '@/frontend/services/map/along/MapGroundAlong'
import { upTo } from '../../../../plugins/builders/fixes'
import { it } from '../../../../plugins/it/mapHeights'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the heights of the map along a way', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reaches back over a way that is going when its map comes on the way', async ({
    north,
    south,
    hills,
    overEquator,
  }) => {
    const along = new MapGroundAlong()
    expect(await along.of('going', upTo(overEquator, 500))).toBeUndefined()
    await hills(north, south)
    const ground = await along.of('going', overEquator)
    expect(ground).toHaveLength(901)
    expect(ground).not.toContain(null)
    expect(ground?.[0]).toBeCloseTo(274.2, 0)
  })
})
