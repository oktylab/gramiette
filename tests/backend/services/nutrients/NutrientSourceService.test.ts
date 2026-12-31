import { describe, expect } from 'vitest'
import { nutrients } from '@/shared/schemas/nutrients/nutrients'
import { record } from '../../../plugins/builders/foods'
import { ateOn } from '../../../plugins/builders/nutrientDays'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/it'
import { stored } from '../../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('bestInCalcium', ({ app }) => async (per: '100g' | '100kcal') => {
  const shelf = [
    { name: 'Kale, raw', category: 'vegetables', nutrients: { energy: 35, calcium: 254 } },
    { name: 'Gouda', category: 'dairy', nutrients: { energy: 356, calcium: 700 } },
    { name: 'Oregano, dried', category: 'spices', nutrients: { energy: 265, calcium: 1597 } },
    { name: 'Oat drink, enriched', category: 'grains', nutrients: { energy: 46, calcium: 900 } },
    { name: 'Nougat', category: 'sweets', nutrients: { energy: 400, calcium: 800 } },
  ]
  await stored(...shelf.map((food) => record(food)))
  const { catalogue } = await app.ask(nutrients.sources, { params: { code: 'calcium' }, query: { per, date: TODAY } })
  return catalogue.map(({ name }) => name)
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('sources, where a nutrient comes from', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names plain foods of the catalogue, the richest one on top', async ({ bestInCalcium }) => {
    expect(await bestInCalcium('100g')).toEqual(['Gouda', 'Kale, raw'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has another order when calories count: 254 mg in 35 kcal is more than 700 mg in 356', async ({
    bestInCalcium,
  }) => {
    expect(await bestInCalcium('100kcal')).toEqual(['Kale, raw', 'Gouda'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes one food of each kind', async ({ bestInCalcium }) => {
    const kinds = ['Yogurt, plain', 'Yogurt, with fruit', 'Tofu, firm']
    await stored(
      ...kinds.map((name, i) => record({ name, sourceId: `fdc${i}`, nutrients: { energy: 90, calcium: 200 - i } })),
    )
    expect(await bestInCalcium('100g')).toEqual(['Gouda', 'Kale, raw', 'Yogurt, plain', 'Tofu, firm'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps apart what the person ate of it themselves', async ({ app }) => {
    await ateOn(app, TODAY, { energy: 380, calcium: 310 }, 'Cheese toast')
    const answer = await app.ask(nutrients.sources, {
      params: { code: 'calcium' },
      query: { per: '100g', date: TODAY },
    })
    const toast = { name: 'Cheese toast', foodId: null, times: 1, perPortion: 310 }
    expect(answer).toMatchObject({ code: 'calcium', unit: 'mg', mine: [toast], catalogue: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not say where to get what one should have less of, or what is no nutrient', async ({ app }) => {
    expect(await app.refusal(nutrients.sources, { params: { code: 'sodium' } })).toBe('invalid_nutrient')
    expect(await app.refusal(nutrients.sources, { params: { code: 'caffeine-free' } })).toBe('invalid_nutrient')
    const asked = { params: { code: 'calcium' }, query: { per: 'cup' } }
    expect(await app.refusal(nutrients.sources, asked)).toBe('invalid_query')
  })
})
