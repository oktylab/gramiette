import { describe, expect, it as base } from 'vitest'
import { amountsOf, amountsOn, type LoggedFood } from '@/rules/nutrients/amounts'
import { dailyAverage } from '@/rules/nutrients/dailyAverage'
import { topSources } from '@/rules/nutrients/topSources'
import { variation } from '@/rules/nutrients/variation'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('amountsOf, one nutrient', () => {
  /** `logged`: two days of food, 1600 kcal together */
  const it = base.extend('logged', (): LoggedFood[] => [
    { date: '2026-10-01', name: 'Lentils', nutrients: { energy: 300, vitamin_b9: 200 } },
    { date: '2026-10-01', name: 'Pizza', nutrients: { energy: 900 } },
    { date: '2026-10-02', name: 'Lentils', nutrients: { energy: 300, vitamin_b9: 100 } },
    { date: '2026-10-02', name: 'Sugar', nutrients: { energy: 100, vitamin_b9: 0 } },
  ])

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out food that does not state it, and keeps a stated zero', ({ logged }) => {
    const amounts = amountsOf('vitamin_b9', logged)
    expect(amounts.foods.map(({ name, value }) => [name, value])).toEqual([
      ['Lentils', 200],
      ['Lentils', 100],
      ['Sugar', 0],
    ])
    expect(amounts.energy.map(({ kcal }) => kcal)).toEqual([300, 900, 300, 100])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the average of a day, and how much of the food states it', ({ logged }) => {
    const amounts = amountsOf('vitamin_b9', logged)
    // (200 + 100 + 0) / 2, and 700 of 1600 kcal
    expect(dailyAverage(amounts, 2)).toEqual({ average: 150, coverage: 0.4375 })
    expect(dailyAverage(amountsOn(new Set(), amounts), 0)).toEqual({ average: 0, coverage: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names what brought most of it', ({ logged }) => {
    const { foods } = amountsOf('energy', logged)
    // pizza 900, lentils 600 and sugar 100 of 1600
    expect(topSources({ foods, energy: [] })).toEqual([
      { name: 'Pizza', share: 0.56 },
      { name: 'Lentils', share: 0.38 },
      { name: 'Sugar', share: 0.06 },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names three at most, and none that brought nothing', () => {
    const foods = ['a', 'b', 'c', 'd'].map((name, i) => ({ date: '2026-10-01', name, value: i, kcal: 1 }))
    expect(topSources({ foods, energy: [] }).map(({ name }) => name)).toEqual(['d', 'c', 'b'])
    expect(topSources({ foods: foods.slice(0, 1), energy: [] })).toEqual([])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('variation, how much the days differ', () => {
  /** `eaten(values)`: so much on each day from the first of October on */
  const it = base.extend('eaten', () => (values: number[]): Parameters<typeof variation>[0] => ({
    foods: values.map((value, i) => ({ date: `2026-10-0${i + 1}`, name: 'x', value, kcal: 1 })),
    energy: [],
  }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is nothing when every day holds the same', ({ eaten }) => {
    expect(variation(eaten([4, 4, 4, 4, 4, 4, 4]), 7, 4)).toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts the days that hold none of it as zeros', ({ eaten }) => {
    // six days of 7 and one of 0 make 6 a day: (6 x 1 + 36) / 6 = 7
    expect(variation(eaten([7, 7, 7, 7, 7, 7]), 7, 6)).toBeCloseTo(Math.sqrt(7) / 6, 12)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not known from six days, nor from an average of zero', ({ eaten }) => {
    expect(variation(eaten([4, 4, 4, 4, 4, 4]), 6, 4)).toBeNull()
    expect(variation(eaten([0, 0, 0, 0, 0, 0, 0]), 7, 0)).toBeNull()
  })
})
