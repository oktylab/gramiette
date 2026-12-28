import { describe, expect, it } from 'vitest'
import { amountsOf, amountsOn, type Logged } from '@/rules/nutrients/amounts'
import { dailyAverage } from '@/rules/nutrients/dailyAverage'
import { topSources } from '@/rules/nutrients/topSources'
import { variation } from '@/rules/nutrients/variation'

const label = (form: string): Logged['doses'][number]['snapshot'] => ({
  name: 'Tablet',
  ingredients: [{ name: 'Folate', form, unit: 'µg', nutrientCode: 'vitamin_b9', elementalAmount: 100 }],
})

const LOGGED: Logged = {
  foods: [
    { date: '2026-10-01', name: 'Lentils', nutrients: { energy: 300, vitamin_b9: 200 } },
    { date: '2026-10-01', name: 'Pizza', nutrients: { energy: 900 } },
    { date: '2026-10-02', name: 'Lentils', nutrients: { energy: 300, vitamin_b9: 100 } },
    { date: '2026-10-02', name: 'Sugar', nutrients: { energy: 100, vitamin_b9: 0 } },
  ],
  doses: [{ date: '2026-10-02', nutrients: { vitamin_b9: 100 }, snapshot: label('folic acid') }],
}
const DAYS = new Set(['2026-10-01', '2026-10-02'])

describe('amounts of one nutrient', () => {
  const amounts = amountsOf('vitamin_b9', LOGGED)

  it('leaves out food that does not state it, and keeps a stated zero', () => {
    expect(amounts.foods.map(({ name, value }) => [name, value])).toEqual([
      ['Lentils', 200],
      ['Lentils', 100],
      ['Sugar', 0],
    ])
    expect(amounts.energy.map(({ kcal }) => kcal)).toEqual([300, 900, 300, 100])
  })

  it('counts folic acid 1.7 times and keeps what the label states', () => {
    expect(amounts.doses).toMatchObject([{ value: 170, stated: 100 }])
  })

  it('gives the average of a day, and how much of the food states it', () => {
    // food (200 + 100 + 0) / 2, tablets 170 / 2, and 700 of 1600 kcal
    expect(dailyAverage(amounts, 2)).toEqual({ food: 150, supplements: 85, coverage: 0.4375 })
    expect(dailyAverage(amountsOn(new Set(), amounts), 0)).toEqual({ food: 0, supplements: 0, coverage: 0 })
  })

  it('names what brought most of it', () => {
    // lentils 300 and tablets 170 of 470
    expect(topSources(amountsOn(DAYS, amounts))).toEqual([
      { name: 'Lentils', share: 0.64 },
      { name: 'Tablet', share: 0.36 },
    ])
  })

  it('names three at most, and none that brought nothing', () => {
    const foods = ['a', 'b', 'c', 'd'].map((name, i) => ({ date: '2026-10-01', name, value: i, kcal: 1 }))
    expect(topSources({ foods, doses: [], energy: [] }).map(({ name }) => name)).toEqual(['d', 'c', 'b'])
    expect(topSources({ foods: foods.slice(0, 1), doses: [], energy: [] })).toEqual([])
  })
})

describe('how much the days differ', () => {
  const eaten = (values: number[]): Parameters<typeof variation>[0] => ({
    foods: values.map((value, i) => ({ date: `2026-10-0${i + 1}`, name: 'x', value, kcal: 1 })),
    doses: [],
    energy: [],
  })

  it('is nothing when every day holds the same', () => {
    expect(variation(eaten([4, 4, 4, 4, 4, 4, 4]), 7, 4)).toBe(0)
  })

  it('counts the days that hold none of it as zeros', () => {
    // six days of 7 and one of 0 make 6 a day: (6 x 1 + 36) / 6 = 7
    expect(variation(eaten([7, 7, 7, 7, 7, 7]), 7, 6)).toBeCloseTo(Math.sqrt(7) / 6, 12)
  })

  it('is not known from six days, nor from an average of zero', () => {
    expect(variation(eaten([4, 4, 4, 4, 4, 4]), 6, 4)).toBeNull()
    expect(variation(eaten([0, 0, 0, 0, 0, 0, 0]), 7, 0)).toBeNull()
  })
})
