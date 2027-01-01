import { describe, expect, it } from 'vitest'
import { areaAround, areaUnder, edgesOf, isInArea } from '@/frontend/utils/map/mapArea'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the area of a map that is downloaded', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lies around its place, holds what is in it and nothing beside it, over the date line too', () => {
    const area = areaAround({ lat: 38.7139, lon: -9.1395 })
    const [west, south, east, north] = edgesOf(area)
    const bit = 0.0001
    const places = [
      { what: 'the place itself', lat: 38.7139, lon: -9.1395, isIn: true },
      { what: 'the corner in the northwest', lat: north - bit, lon: west + bit, isIn: true },
      { what: 'the corner in the southeast', lat: south + bit, lon: east - bit, isIn: true },
      { what: 'a step to the north', lat: north + bit, lon: west + bit, isIn: false },
      { what: 'a step to the east', lat: south + bit, lon: east + bit, isIn: false },
    ]
    for (const { what, lat, lon, isIn } of places) expect.soft(isInArea(area, { lat, lon }), what).toBe(isIn)

    const fiji = areaAround({ lat: -16.8, lon: 179.99 })
    const [left, , right] = edgesOf(fiji)
    expect([left < 180, right > 180], 'one piece on both sides').toEqual([true, true])
    expect(isInArea(fiji, { lat: -16.8, lon: -179.99 })).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is offered for the middle of the map, unless it is there, on its way or too far below', () => {
    const [lisbon, porto] = [
      { lat: 38.7139, lon: -9.1395 },
      { lat: 41.1496, lon: -8.611 },
    ]
    const under = { middle: lisbon, zoom: 11, chosen: null, begun: [], named: null, has: () => false }
    expect(areaUnder(under)?.id).toBe('1942-1568-4')
    expect(areaUnder({ ...under, middle: porto })?.id).toBe('1948-1531-4')
    expect(areaUnder({ ...under, zoom: 6 }), 'from far away').toBeNull()
    expect(areaUnder({ ...under, has: () => true }), 'it is on the phone').toBeNull()
    const begun = areaAround({ lat: 38.75, lon: -9.2 })
    expect(areaUnder({ ...under, begun: [begun] }), 'on its way already').toBe(begun)
    const named = areaAround({ lat: 38.7, lon: -9.15 })
    expect(areaUnder({ ...under, named }), 'the same area keeps its first name').toBe(named)
    expect(areaUnder({ ...under, named, middle: porto })?.id, 'another area has its own').toBe('1948-1531-4')
    const chosen = areaAround(porto)
    expect(areaUnder({ ...under, zoom: 6, chosen, has: () => true }), 'touched').toBe(chosen)
  })
})
