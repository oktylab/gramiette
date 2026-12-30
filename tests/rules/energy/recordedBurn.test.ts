import { describe, expect, it as base } from 'vitest'
import { addDays } from '@/domain/days'
import { recordedBurn, type RecordedDay } from '@/rules/energy/recordedBurn'
import { TODAY } from '../../plugins/clock'

/** `done(daysAgo, kcal, over)`: an activity on each of these days, half an hour of it faster than people walk */
const it = base.extend(
  'done',
  () =>
    (daysAgo: number[], kcal: number, over: Partial<RecordedDay> = {}): RecordedDay[] =>
      daysAgo.map((days) => ({ date: addDays(TODAY, -days), kcal, easyKcal: 0, hardSeconds: 1800, ...over })),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('recordedBurn, what activities add to a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing without any, and without one in the last four weeks', ({ done }) => {
    expect(recordedBurn([], TODAY)).toBeNull()
    expect(recordedBurn(done([28], 300), TODAY)).toBeNull()
    expect(recordedBurn(done([27], 300), TODAY)).toMatchObject({ kcal: 10 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the mean of four weeks, less what the body saves elsewhere', ({ done }) => {
    // three times a week for five weeks, 12 times in the last four: 12 x 200 x 0.72 / 28 = 61.7
    const runs = done([1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26, 29, 31, 33], 200)
    expect(recordedBurn(runs, TODAY)).toEqual({ kcal: 60, easyKcal: 0, trainingDays: 3, isEnough: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells apart what was no faster than people walk, and counts no training day for it', ({ done }) => {
    // 10 walks of 100 and 4 rides of 400: 1000 and 1600; x 0.72 / 28 = 25.7 and 41.1, together 66.9
    const walks = done([1, 3, 5, 8, 10, 12, 15, 17, 19, 27], 100, { easyKcal: 100, hardSeconds: 0 })
    const rides = done([2, 9, 16, 23, 30], 400)
    expect(recordedBurn([...walks, ...rides], TODAY)).toEqual({
      kcal: 70,
      easyKcal: 30,
      trainingDays: 1,
      isEnough: true,
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes ten minutes of a day for training, and no run for the bus', ({ done }) => {
    expect(recordedBurn(done([1, 3], 200, { hardSeconds: 599 }), TODAY)).toMatchObject({ trainingDays: 0 })
    // two of 5 minutes on one day
    expect(recordedBurn(done([1, 1], 200, { hardSeconds: 300 }), TODAY)).toMatchObject({ trainingDays: 1 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts two on one day as one training day', ({ done }) => {
    expect(recordedBurn(done([1, 1, 3, 3], 200), TODAY)).toMatchObject({ trainingDays: 2 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is spread over the days since the first one, and over a week at least', ({ done }) => {
    // 300 x 0.72 / 7 = 30.9, not a quarter of it
    expect(recordedBurn(done([0], 300), TODAY)).toMatchObject({ kcal: 30, trainingDays: 1 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['is not enough before four weeks', [27, 20, 13, 6], false],
    ['is enough from four weeks on', [28, 27, 20, 13, 6], true],
    ['is enough with one of the four weeks empty', [60, 1, 8, 15], true],
    ['is not enough with two of them empty', [60, 1, 8], false],
  ] as const)('%s', ([, days, isEnough], { done }) => {
    expect(recordedBurn(done([...days], 300), TODAY)).toMatchObject({ isEnough })
  })
})
