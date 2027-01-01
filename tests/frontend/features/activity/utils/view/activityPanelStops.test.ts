import { describe, expect, it } from 'vitest'
import { heightsIn, howLow, stopAfter } from '@/frontend/features/activity/utils/view/activityPanelStops'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the panel over the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves room for the map, also on a small phone with large text', () => {
    const needs = { whole: 1400, half: 430, down: 220 }
    expect(heightsIn(844, 'ready', needs)).toEqual({ up: 644, half: 430, down: 220 })
    expect(heightsIn(844, 'editing', { ...needs, whole: 430 }), 'it stays').toEqual({ up: 430, half: 430, down: 430 })
    const small = { whole: 700, half: 500, down: 240 }
    expect(heightsIn(560, 'saved', small), 'and is pulled up all the same').toEqual({ up: 450, half: 360, down: 240 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is pulled up as far as there is something in it, and not at all where the middle shows everything', () => {
    for (const [what, whole, up] of [
      ['one row more', 492, 492],
      ['a few rows more', 590, 590],
      ['more than fits', 2000, 644],
      ['nothing more', 430, 430],
      ['less than a finger moves', 433, 430],
    ] as const)
      expect.soft(heightsIn(844, 'ready', { whole, half: 430, down: 220 }).up, what).toBe(up)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes to the nearest place when it is let go, or one further when it is thrown', () => {
    const stops = [
      { stop: 'up' as const, at: 0 },
      { stop: 'half' as const, at: 200 },
      { stop: 'down' as const, at: 450 },
    ]
    for (const [what, at, speed, stop] of [
      ['slowly', 260, 0, 'half'],
      ['slowly and far down', 420, 100, 'down'],
      ['thrown down', 210, 900, 'down'],
      ['thrown down from the top, not past the middle', 20, 900, 'half'],
      ['thrown up', 440, -900, 'half'],
      ['thrown up in the middle', 190, -900, 'up'],
    ] as const)
      expect.soft(stopAfter(stops, at, speed)?.stop, what).toBe(stop)

    const low = [0, 200, 262.5, 325, 450].map((at) => howLow(stops, at))
    expect(low, 'and fades only below the middle').toEqual([0, 0, 0.25, 0.5, 1])
    expect(howLow([{ stop: 'half', at: 0 }], 0), 'one that cannot go down').toBe(0)
  })
})
