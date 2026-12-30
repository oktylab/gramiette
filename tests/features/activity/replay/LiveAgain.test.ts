import { describe, expect, it as base } from 'vitest'
import { LiveAgain } from '@/features/activity/replay/LiveAgain'
import { metresBetween } from '@/rules/activity/distance'
import { fixesOf } from '../../../plugins/builders/fixes'

/** `lost`: ten minutes to the north, and from the 200th to the 290th second the phone says nothing */
const it = base.extend('lost', () => {
  const all = fixesOf(600, (second) => ({ north: 1.4 * second }))
  const isSaid = (_: unknown, second: number): boolean => second <= 200 || second >= 290
  return new LiveAgain({
    ...all,
    t: all.t.filter(isSaid),
    lat: all.lat.filter(isSaid),
    lon: all.lon.filter(isSaid),
    h: all.h.filter(isSaid),
    acc: all.acc.filter(isSaid),
    air: all.air.filter(isSaid),
    speed: all.speed.filter(isSaid),
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('LiveAgain', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stands and counts nothing while the phone said nothing', ({ lost }) => {
    const before = lost.at(200)
    const meanwhile = lost.at(250)
    expect(meanwhile.motion).toBe('lost')
    expect(meanwhile.here.place).toEqual(before.here.place)
    expect(meanwhile.unsure?.tail.at(-1)).toEqual(before.unsure?.tail.at(-1))
    expect(meanwhile.live.metres).toBe(before.live.metres)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes on where the phone is once it says so again', ({ lost }) => {
    lost.at(250)
    const after = lost.at(330)
    expect(after.motion).toBe('foot')
    const begin = { lat: 0, lon: 0 }
    expect(metresBetween(begin, after.unsure?.tail.at(-1) ?? begin)).toBeCloseTo(1.4 * 330, -1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows nothing of what came later when it is put back', ({ lost }) => {
    lost.at(500)
    const { way, live } = lost.at(100)
    expect(way?.raw).toHaveLength(101)
    expect(live.metres).toBeGreaterThan(120)
    expect(live.metres).toBeLessThan(145)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('points where the phone pointed then', () => {
    const turning = new LiveAgain(fixesOf(60, (second) => ({ north: 1.4 * second, heading: second * 3 })))
    expect(turning.at(20).here.heading).toBe(60)
    expect(turning.at(50).here.heading).toBe(150)
    expect(turning.at(10).here.heading).toBe(30)
  })
})
