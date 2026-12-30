import { describe, expect } from 'vitest'
import { tailOf } from '@/features/activity/going/tailOf'
import { partsOf } from '@/rules/activity/partsOf'
import { wayOf } from '@/rules/activity/wayOf'
import { fixesOf } from '../../../plugins/builders/fixes'
import { it as base } from '../../../plugins/it'

/** `live(standsFrom)`: the end of a walk of two minutes to the north, in which somebody stands from that second on */
const it = base.extend('live', () => (standsFrom: number) => {
  const fixes = fixesOf(120, (t) => ({ north: 1.4 * Math.min(t, standsFrom), speed: t < standsFrom ? 1.4 : 0 }))
  const way = wayOf(fixes)
  if (!way.track) throw new Error('nobody walked')
  return tailOf({ track: way.track, at: way.at, parts: partsOf(fixes, way), raw: [] })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('tailOf', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the last seconds off a line that goes on, and leaves no gap before them', ({ live }) => {
    const { way, tail } = live(120)
    expect(tail.at(-1)?.t).toBe(119)
    expect(tail[0]?.t).toBeLessThanOrEqual(102)
    const end = way.parts.at(-1)?.places.at(-1)
    expect(end?.lat).toBeCloseTo(tail[0]?.lat ?? 0, 6)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the dot of somebody who stands on the line, and the stop in it', ({ live }) => {
    const { way, tail } = live(60)
    expect(way.parts.at(-1)?.is).toBe('stop')
    expect(tail.at(-1)?.t).toBe(119)
    expect(tail.at(-1)?.lat).toBe(way.parts.at(-1)?.places.at(-1)?.lat)
  })
})
