import { describe, expect, it } from 'vitest'
import { mapBearing } from '@/frontend/utils/map/mapBearing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the turn of the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('follows the phone the short way round, calmly, and rests while it only sways', () => {
    expect(mapBearing(350, 10, 16), 'over north').toBeGreaterThan(350)
    expect(mapBearing(-170, 170, 16)).toBeLessThan(-170)
    const lies = Array.from({ length: 200 }).reduce<number>((from) => mapBearing(from, 90, 16), 0)
    expect(Math.abs(lies - 90)).toBeLessThan(1.5)
    expect([mapBearing(90, 91, 16), mapBearing(90, 89, 16)]).toEqual([90, 90])
    expect(mapBearing(0, 179, 16), 'a fifth of a degree in a millisecond at most').toBeCloseTo(3.2, 5)
    const [one, two] = [mapBearing(0, 20, 16), mapBearing(mapBearing(0, 20, 8), 20, 8)]
    expect(one, 'as far on a screen with twice the pictures a second').toBeCloseTo(two, 3)
    expect(one, 'a small turn takes 280 ms for two thirds of it').toBeCloseTo(1.111, 3)
  })
})
