import { describe, expect, it as base } from 'vitest'
import { standing } from '@/shared/calculations/activity/engine/standing'
import { wandering } from '../../../../plugins/builders/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Walk {
  speed: number
  felt: number | null
  stands?: [number, number]
  feltStanding?: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('stood', () => ({ speed, felt, stands: [from, to] = [300, 300], feltStanding = 0 }: Walk) => {
  const off = wandering(2)
  const is = standing(
    Array.from({ length: 300 }, (_, t) => {
      const { north, east } = off()
      const gone = speed * (Math.min(t, from) + Math.max(0, t - to))
      return {
        t,
        at: [east, gone + north] as const,
        speed: t >= from && t < to ? feltStanding : felt,
        off: 3,
        isRough: false,
        isBeside: false,
      }
    }),
  )
  return { first: is.indexOf(true), last: is.lastIndexOf(true), seconds: is.filter(Boolean).length }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('standing', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is known within a few seconds, whatever the phone feels of it', ({ stood }) => {
    const walks: Record<string, Walk> = {
      'the phone feels it': { speed: 1.4, felt: 1.4 },
      'the phone feels a little of the way it swings': { speed: 1.4, felt: 1.4, feltStanding: 0.3 },
      'the phone never says how fast it goes': { speed: 1.4, felt: null, feltStanding: null },
    }
    for (const [what, walk] of Object.entries(walks)) {
      const { first, last } = stood({ ...walk, stands: [100, 200] })
      expect.soft(Math.abs(first - 100), what).toBeLessThan(9)
      expect.soft(Math.abs(last - 199), what).toBeLessThan(9)
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not said of somebody who goes', ({ stood }) => {
    const walks: Record<string, Walk> = {
      'a walk': { speed: 1.4, felt: 1.4 },
      'a run': { speed: 3, felt: 3 },
      'somebody slow whom the phone does not feel at all': { speed: 0.9, felt: 0 },
      'one second that felt nothing': { speed: 1.4, felt: 1.4, stands: [150, 151] },
    }
    for (const [what, walk] of Object.entries(walks)) expect.soft(stood(walk).seconds, what).toBe(0)
  })
})
