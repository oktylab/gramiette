import { describe, expect, it } from 'vitest'
import { nutrients } from '@/contracts/nutrients'
import { record } from '../../builders/foods'
import { ateOn } from '../../builders/nutrientDays'
import { TODAY } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'
import { stored } from '../../support/person'

type PerPortion = '100g' | '100kcal'

const SHELF = [
  { name: 'Kale, raw', category: 'vegetables', nutrients: { energy: 35, calcium: 254 } },
  { name: 'Gouda', category: 'dairy', nutrients: { energy: 356, calcium: 700 } },
  // nobody lives on what is strewn by the spoon, on what had the mineral put into it, or on sweets
  { name: 'Oregano, dried', category: 'spices', nutrients: { energy: 265, calcium: 1597 } },
  { name: 'Oat drink, enriched', category: 'grains', nutrients: { energy: 46, calcium: 900 } },
  { name: 'Nougat', category: 'sweets', nutrients: { energy: 400, calcium: 800 } },
]

describe('where a nutrient comes from', () => {
  const app = openApp()

  async function bestInCalcium(per: PerPortion): Promise<string[]> {
    await stored(...SHELF.map((food) => record({ ...food, sourceId: food.name })))
    const { catalogue } = await app.ask(nutrients.sources, { query: { nutrient: 'calcium', per, date: TODAY } })
    return catalogue.map(({ name }) => name)
  }

  it('names plain foods of the catalogue, the richest one on top', async () => {
    expect(await bestInCalcium('100g')).toEqual(['Gouda', 'Kale, raw'])
  })

  it('has another order when calories count: 254 mg in 35 kcal is more than 700 mg in 356', async () => {
    expect(await bestInCalcium('100kcal')).toEqual(['Kale, raw', 'Gouda'])
  })

  it('takes one food of each kind', async () => {
    // the survey foods of the USDA, whose ids begin like this: what comes before the comma is the kind
    const kinds = ['Yogurt, plain', 'Yogurt, with fruit', 'Tofu, firm']
    await stored(
      ...kinds.map((name, i) => record({ name, sourceId: `fdc${i}`, nutrients: { energy: 90, calcium: 200 - i } })),
    )
    expect(await bestInCalcium('100g')).toEqual(['Gouda', 'Kale, raw', 'Yogurt, plain', 'Tofu, firm'])
  })

  it('keeps apart what the person ate of it themselves', async () => {
    await ateOn(app, TODAY, { energy: 380, calcium: 310 }, 'Cheese toast')
    const answer = await app.ask(nutrients.sources, { query: { nutrient: 'calcium', per: '100g', date: TODAY } })
    const toast = { name: 'Cheese toast', foodId: null, times: 1, perPortion: 310 }
    expect(answer).toMatchObject({ code: 'calcium', unit: 'mg', mine: [toast], catalogue: [] })
  })

  it('does not say where to get what one should have less of, or what is no nutrient', async () => {
    const refused = (nutrient: string): Promise<string> => app.refusal(nutrients.sources, { query: { nutrient } })
    expect(await refused('sodium')).toBe('invalid_nutrient')
    expect(await refused('caffeine-free')).toBe('invalid_query')
  })
})
