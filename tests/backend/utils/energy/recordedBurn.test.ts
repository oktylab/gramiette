import { describe, expect, it as base } from 'vitest'
import { recordedBurn, type RecordedDay } from '@/backend/utils/energy/recordedBurn'
import { addDays } from '@/shared/utils/days'
import { TODAY } from '../../../plugins/clock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  it('is the mean of four weeks, less the 28 % the body saves elsewhere', ({ done }) => {
    const threeAWeek = [1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26, 29, 31, 33]
    const twelveOf200 = Math.round((12 * 200 * 0.72) / 28 / 10) * 10
    expect(twelveOf200).toBe(60)
    expect(recordedBurn(done(threeAWeek, 200), TODAY)).toEqual({
      kcal: twelveOf200,
      easyKcal: 0,
      trainingDays: 3,
      isEnough: true,
    })

    const walks = done([1, 3, 5, 8, 10, 12, 15, 17, 19, 27], 100, { easyKcal: 100, hardSeconds: 0 })
    const runs = done([2, 9, 16, 23, 30], 400)
    expect(recordedBurn([...walks, ...runs], TODAY), 'walks are told apart, and are no training').toEqual({
      kcal: 70,
      easyKcal: 30,
      trainingDays: 1,
      isEnough: true,
    })
    const today = recordedBurn(done([0], 300), TODAY)
    expect(today, 'spread over a week at least').toMatchObject({ kcal: 30, trainingDays: 1 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes ten minutes of a day for training, however many ways they were', ({ done }) => {
    const trainings = (daysAgo: number[], hardSeconds: number): number | undefined =>
      recordedBurn(done(daysAgo, 200, { hardSeconds }), TODAY)?.trainingDays
    expect(trainings([1, 3], 599), 'a run for the bus').toBe(0)
    expect(trainings([1, 3], 600)).toBe(2)
    expect(trainings([1, 1], 300), 'two halves of ten minutes').toBe(1)
    expect(trainings([1, 1, 3, 3], 1800), 'two on one day').toBe(2)
    expect(trainings([...Array(28).keys()], 1800), 'every day of four weeks').toBe(7)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts after four weeks with an activity in three of them, and is nothing after four without', ({ done }) => {
    expect(recordedBurn([], TODAY)).toBeNull()
    expect(recordedBurn(done([28], 300), TODAY)).toBeNull()
    expect(recordedBurn(done([27], 300), TODAY)).toMatchObject({ kcal: 10 })
    const enough = (daysAgo: number[]): boolean | undefined => recordedBurn(done(daysAgo, 300), TODAY)?.isEnough
    expect(enough([27, 20, 13, 6]), 'a day short of four weeks').toBe(false)
    expect(enough([28, 27, 20, 13, 6])).toBe(true)
    expect(enough([60, 1, 8, 15]), 'one week without').toBe(true)
    expect(enough([60, 1, 8]), 'two weeks without').toBe(false)
  })
})
