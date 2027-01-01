import { describe, expect } from 'vitest'
import { MapWay } from '@/frontend/services/map/canvas/MapWay'
import { unsurePart } from '../../../../plugins/builders/mapViews'
import { it } from './MapWay.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('where a way is unsure', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is worked out again only where it has changed, and is as right as from the start', async ({ screen, open }) => {
    const { areas } = screen.chip
    const map = await open(MapWay, { parts: [unsurePart(), unsurePart(2.36)] })
    expect(areas, 'one picture for each').toHaveLength(2)
    await map.show({ parts: [unsurePart(), unsurePart(2.36)] })
    expect(areas, 'the same way read once more').toHaveLength(2)

    const grown = [unsurePart(), unsurePart(2.36, [30, 30, 60])]
    await map.show({ parts: grown })
    expect(areas, 'only the stretch that grows').toHaveLength(3)
    const [last] = areas.slice(-1)
    await open(MapWay, { parts: grown })
    expect(areas.slice(3)).toContainEqual(last)
    expect(areas.slice(0, 2)).not.toContainEqual(last)
  })
})
