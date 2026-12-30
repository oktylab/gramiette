import { describe, expect, it as base } from 'vitest'
import { standing } from '@/rules/activity/smooth/standing'
import { wandering } from '../../../plugins/builders/fixes'

interface Walk {
  /** m/s from the first second on, and how fast the phone says it is; null where it does not say */
  speed: number
  felt: number | null
  /** the seconds somebody stands, and what the phone feels then */
  stands?: [number, number]
  feltStanding?: number | null
}

/** `stood(walk)`: the first and the last of 300 seconds in which somebody stands, while the places wander by 2 m */
const it = base.extend('stood', () => ({ speed, felt, stands: [from, to] = [300, 300], feltStanding = 0 }: Walk) => {
  const off = wandering(2)
  const is = standing(
    Array.from({ length: 300 }, (_, t) => {
      const { north, east } = off()
      const gone = speed * (Math.min(t, from) + Math.max(0, t - to))
      return { t, at: [east, gone + north] as const, speed: t >= from && t < to ? feltStanding : felt }
    }),
  )
  return { first: is.indexOf(true), last: is.lastIndexOf(true), seconds: is.filter(Boolean).length }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('standing', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['the phone feels it', { speed: 1.4, felt: 1.4 }],
    ['the phone feels a little of the way it swings', { speed: 1.4, felt: 1.4, feltStanding: 0.3 }],
    ['the phone never says how fast it goes', { speed: 1.4, felt: null, feltStanding: null }],
  ] as const)('is known within a few seconds when %s', ([, walk], { stood }) => {
    const { first, last } = stood({ ...walk, stands: [100, 200] })
    expect(Math.abs(first - 100)).toBeLessThan(9)
    expect(Math.abs(last - 199)).toBeLessThan(9)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a walk', { speed: 1.4, felt: 1.4 }],
    ['a run', { speed: 3, felt: 3 }],
    ['somebody slow whom the phone does not feel at all', { speed: 0.9, felt: 0 }],
  ] as const)('is not said of %s', ([, walk], { stood }) => {
    expect(stood(walk).seconds).toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not said of one second that felt nothing', ({ stood }) => {
    expect(stood({ speed: 1.4, felt: 1.4, stands: [150, 151] }).seconds).toBe(0)
  })
})
