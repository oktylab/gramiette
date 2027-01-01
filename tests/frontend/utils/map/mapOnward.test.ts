import { describe, expect } from 'vitest'
import { mapJoined, mapOnward } from '@/frontend/utils/map/mapOnward'
import { north, walked } from '../../../plugins/builders/mapViews'
import { it } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the line still ahead of a way that is played again', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins at the dot and is the finished line again 30 m on', () => {
    const { path, until } = mapOnward(walked(200), 50)
    expect(until, 'from there on it is drawn as it is').toBe(80)
    const dot = { lat: north(44), lon: north(4) }
    const joined = mapJoined(path, dot, 50)
    expect(joined[0]).toEqual(dot)
    expect(joined.at(-1)?.lat).toBeCloseTo(north(80), 9)
    expect(joined.at(-1)?.lon).toBeCloseTo(0, 9)
    const aside = joined.map(({ lon }) => lon / north(1))
    expect(aside, 'and comes nearer with every step').toEqual(aside.toSorted((a, b) => b - a))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('ends with the way, and does not reach over a break', () => {
    expect(mapOnward(walked(60), 50).until, 'the last place').toBe(59)
    expect(mapOnward(walked(60), 70), 'nothing is ahead').toEqual({ path: [], until: 59 })
    expect(mapOnward(walked(200, 55), 50).until, 'up to the break').toBe(55)
    const { path } = mapOnward(walked(200, 50), 50)
    expect(mapJoined(path, { lat: 0, lon: 0 }, 50), 'what follows a break begins where it begins').toEqual([])
  })
})
