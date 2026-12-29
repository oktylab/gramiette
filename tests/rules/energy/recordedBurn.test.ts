import { describe, expect, it } from 'vitest'
import { addDays } from '@/domain/days'
import { burnParts } from '@/rules/energy/burnParts'
import { recordedBurn, type RecordedDay } from '@/rules/energy/recordedBurn'

const TODAY = '2026-12-28'

const on = (daysAgo: number, kcal: number, kind: RecordedDay['kind'] = 'gym'): RecordedDay => ({
  date: addDays(TODAY, -daysAgo),
  kind,
  kcal,
})

describe('what the recorded activities add to a day', () => {
  it('is nothing without any, and without one in the last four weeks', () => {
    expect(recordedBurn([], TODAY)).toBeNull()
    expect(recordedBurn([on(28, 300)], TODAY)).toBeNull()
  })

  it('is the mean of four weeks, less what the body saves elsewhere', () => {
    // three times a week for five weeks; 12 in the last four: 12 x 200 x 0.72 / 28 = 61.7
    const done = [0, 1, 2, 3, 4].flatMap((week) => [1, 3, 5].map((day) => on(week * 7 + day, 200)))
    expect(recordedBurn(done, TODAY)).toEqual({ kcal: 60, walkedKcal: 0, trainingDays: 3, isEnough: true })
  })

  it('tells walks apart, and counts no training day for them', () => {
    // 10 walks of 100 and 4 rides of 400: 1000 and 1600; x 0.72 / 28 = 25.7 and 41.1, together 66.9
    const walks = [1, 3, 5, 8, 10, 12, 15, 17, 19, 27].map((ago) => on(ago, 100, 'walk'))
    const rides = [2, 9, 16, 30].map((ago) => on(ago, 400, 'cycle'))
    const more = on(23, 400, 'cycle')
    expect(recordedBurn([...walks, ...rides, more], TODAY)).toEqual({
      kcal: 70,
      walkedKcal: 30,
      trainingDays: 1,
      isEnough: true,
    })
  })

  it('does not stand in for what was said before four weeks, or with two of them empty', () => {
    const early = [27, 20, 13, 6].map((ago) => on(ago, 300))
    expect(recordedBurn(early, TODAY)?.isEnough).toBe(false)
    expect(recordedBurn([on(28, 300), ...early], TODAY)?.isEnough).toBe(true)
    expect(recordedBurn([on(60, 300), on(1, 300), on(8, 300)], TODAY)?.isEnough).toBe(false)
  })

  it('is spread over the days since the first one, and over a week at least', () => {
    // 300 x 0.72 / 7 = 30.9, not a quarter of it
    expect(recordedBurn([on(0, 300)], TODAY)).toMatchObject({ kcal: 30, trainingDays: 1 })
  })
})

describe('the burn in three', () => {
  const resting = { kcal: 1600, formula: 'mifflin' as const, terms: [], plus: 0 }
  const recorded = { kcal: 150, walkedKcal: 0, trainingDays: 3, isEnough: false }

  it('adds up to the burn', () => {
    expect(burnParts({ kcal: 2400, resting, recorded })).toEqual({ resting: 1600, activities: 150, day: 650 })
  })

  it('is not told without activities, or when nothing is left for the rest of the day', () => {
    expect(burnParts({ kcal: 2400, resting, recorded: null })).toBeNull()
    expect(burnParts({ kcal: 1750, resting, recorded })).toBeNull()
  })
})
