import { describe, expect, it } from 'vitest'
import { mapOffOf } from '@/shared/calculations/activity/height/heightHabits'
import { heightsSaid } from '../../../../plugins/builders/heights'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('how far off a map is', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is seen beside somebody who rises with it, and not known without', () => {
    const rises = heightsSaid(600, (t) => ({ air: t / 10, map: 500 + t / 10 }))
    expect(mapOffOf(rises), 'the least there is, whatever lies between them').toBe(0.4)
    const roofs = heightsSaid(600, (t) => ({ satellites: 100, map: t % 100 < 50 ? 120 : 100 }))
    expect(mapOffOf(roofs), 'a map with houses in it').toBeGreaterThan(8)
    expect(mapOffOf(roofs)).toBeLessThan(20)
    expect(mapOffOf(heightsSaid(600, () => ({ map: 100 }))), 'nobody beside the map').toBeNull()
    expect(mapOffOf(heightsSaid(600, () => ({ air: 100, satellites: 100 }))), 'no map').toBeNull()
    expect(mapOffOf(heightsSaid(20, () => ({ air: 100, map: 100 }))), 'too short to rise').toBeNull()
  })
})
