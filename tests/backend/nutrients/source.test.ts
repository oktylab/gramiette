import { describe, expect, vi } from 'vitest'
import { nutrients, type NutrientSources } from '@/shared/schemas/nutrients/nutrients'
import { addDays } from '@/shared/utils/days'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { it as base } from '../../plugins/it'
import { TODAY } from '../../plugins/clock'
import { ateOn } from '../../plugins/builders/nutrientDays'
import { record } from '../../plugins/builders/foods'
import { stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('richIn', ({ app }) => (per: '100g' | '100kcal' = '100g'): Promise<NutrientSources> => {
    return app.ask(nutrients.sources, { params: { code: 'calcium' }, query: { per, date: TODAY } })
  })
  .extend('named', ({ richIn }) => async (per?: '100g' | '100kcal'): Promise<string[]> => {
    return (await richIn(per)).catalogue.map(({ name }) => name)
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('where a nutrient comes from', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told by plain foods, one of a kind, by weight or by calories, and looked up again after an hour', async ({
    named,
  }) => {
    const shelf = [
      { name: 'Kale, raw', category: 'vegetables', nutrients: { energy: 35, calcium: 254 } },
      { name: 'Gouda', category: 'dairy', nutrients: { energy: 356, calcium: 700 } },
      { name: 'Oregano, dried', category: 'spices', nutrients: { energy: 265, calcium: 1597 } },
      { name: 'Oat drink, enriched', category: 'grains', nutrients: { energy: 46, calcium: 900 } },
      { name: 'Yogurt, plain', category: 'dairy', nutrients: { energy: 90, calcium: 200 } },
      { name: 'Yogurt, with fruit', category: 'dairy', nutrients: { energy: 90, calcium: 199 } },
    ]
    await stored(...shelf.map((food, i) => record({ sourceId: `fdc${i}`, ...food })))
    expect(await named('100g')).toEqual(['Gouda', 'Kale, raw', 'Yogurt, plain'])
    expect(await named('100kcal'), '726 mg, 222 mg and 197 mg').toEqual(['Kale, raw', 'Yogurt, plain', 'Gouda'])

    const tofu = { name: 'Tofu, firm', category: 'legumes', nutrients: { energy: 144, calcium: 683 } }
    await stored(record({ sourceId: 'fdc9', ...tofu }))
    const now = new Date(`${TODAY}T12:00:00`).getTime()
    vi.setSystemTime(now + 59 * 60_000)
    expect(await named('100g')).toEqual(['Gouda', 'Kale, raw', 'Yogurt, plain'])
    vi.setSystemTime(now + 61 * 60_000)
    expect(await named('100g')).toEqual(['Gouda', 'Tofu, firm', 'Kale, raw', 'Yogurt, plain'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told by what the person eats already, by their usual portion and not how often', async ({ app, richIn }) => {
    const bread = { sourceId: 'bread', name: 'Bread', category: 'other', nutrients: { energy: 250, calcium: 100 } }
    const other = { sourceId: 'other', name: 'Bread', category: 'other', nutrients: { energy: 60, calcium: 120 } }
    const [breadId = '', otherId = ''] = await stored(record(bread), record(other))
    const eats = async (foodId: string, amount: number, daysAgo = 0): Promise<void> => {
      const date = addDays(TODAY, -daysAgo)
      await app.ask(diaryEntries.add, { body: { date, mealSlot: 'lunch', foodId, amount, unit: 'g' } })
    }
    for (const grams of [50, 100, 150]) await eats(breadId, grams)
    await eats(otherId, 250, 120)
    await eats(otherId, 1000, 121)
    await ateOn(app, TODAY, { energy: 380, calcium: 310 }, 'Cheese toast')
    await ateOn(app, TODAY, { energy: 380, calcium: 0 }, 'Sugar')
    await ateOn(app, TODAY, { energy: 380 }, 'Scanned pizza')
    expect(await richIn()).toMatchObject({
      code: 'calcium',
      unit: 'mg',
      reference: 950,
      mine: [
        { name: 'Cheese toast', foodId: null, times: 1, perPortion: 310 },
        { name: 'Bread', foodId: otherId, times: 1, perPortion: 300 },
        { name: 'Bread', foodId: breadId, times: 3, perPortion: 100 },
      ],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is not told of what one should have less of, or of what is no nutrient', async ({ app }) => {
    const wrong = [
      ['sodium', '100g', 'invalid_nutrient'],
      ['caffeine-free', '100g', 'invalid_nutrient'],
      ['calcium', 'cup', 'invalid_query'],
    ] as const
    for (const [code, per, refused] of wrong)
      expect.soft(await app.refusal(nutrients.sources, { params: { code }, query: { per } }), code).toBe(refused)
  })
})
