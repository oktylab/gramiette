import { describe, expect, it } from 'vitest'
import { averageMeal } from '@/rules/meals/averageMeal'

type Eaten = Parameters<typeof averageMeal>[0]

const ate = (day: number, energy: number): Eaten[number] => ({ date: `2026-05-0${day}`, nutrients: { energy } })
const TWO_LUNCHES = [ate(1, 710), ate(4, 640)]

describe('averageMeal', () => {
  it('is the mean of the person from the third day on', () => {
    // the third lunch is in two entries; (710 + 640 + 750) / 3
    const three = [...TWO_LUNCHES, ate(6, 520), ate(6, 230)]
    const own = { basis: 'own', days: 3, fromTargets: false, share: 0.35, nutrients: { energy: 700 } }
    expect(averageMeal(three, 0.35, { energy: 2200 })).toEqual(own)
  })

  it('is until then a part of what the person aims at', () => {
    // 35 % of 2200 kcal and of 80 g
    expect(averageMeal(TWO_LUNCHES, 0.35, { energy: 2200, fat: 80 })).toEqual({
      basis: 'typical',
      days: 2,
      fromTargets: true,
      share: 0.35,
      nutrients: { energy: 770, fat: 28 },
    })
  })

  it('is a part of the reference intakes on food labels for who has no target for energy', () => {
    // 20 % of 2000 kcal, 50 g of protein, 260 g of carbohydrate and 70 g of fat
    const nutrients = { energy: 400, protein: 10, carbohydrate: 52, fat: 14 }
    for (const targets of [null, { protein: 130 }])
      expect(averageMeal([], 0.2, targets)).toMatchObject({ basis: 'typical', fromTargets: false, nutrients })
  })

  it('does not count a day with nothing but tea', () => {
    expect(averageMeal([...TWO_LUNCHES, ate(5, 0)], 0.35, null)).toMatchObject({ basis: 'typical', days: 2 })
  })
})
