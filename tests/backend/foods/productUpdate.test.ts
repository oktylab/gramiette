import { describe, expect, vi } from 'vitest'
import { z } from 'zod'
import { diary } from '@/shared/schemas/diary/diary'
import { foods } from '@/shared/schemas/foods/foods'
import { type FoodCheck, foodUpdates } from '@/shared/schemas/foods/foodUpdates'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { plain } from '../../plugins/builders/foods'
import { offFood, recordedProduct, type Told } from '../../plugins/builders/offProducts'
import { it as base } from '../../plugins/it'
import { eaten } from '../../plugins/person'
import { type Answer, type Asked, network } from '../../plugins/stubs/network'
import { tooLate } from '../../plugins/stubs/tooLate'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('nutella', () => recordedProduct('off-3017620422003.json'))
  .extend('id', ({ app, nutella }) => app.stored(offFood({ ...nutella, code: '3017620422003' })))
  .extend('offSays', ({ nutella }) => (change: Told, values: Told = {}): Asked[] => {
    const nutriments = { ...z.looseObject({}).parse(nutella.nutriments), ...values }
    return network({ '/product/': { body: { status: 1, product: { ...nutella, nutriments, ...change } } } })
  })
  .extend(
    'check',
    ({ app, id }) =>
      (): Promise<FoodCheck> =>
        app.ask(foodUpdates.get, { params: { id } }),
  )
  .extend('nutrients', ({ app, id }) => async (): Promise<NutrientMap> => {
    return (await app.ask(foods.get, { params: { id } })).item.nutrients
  })
  .extend('refusals', ({ app }) => async (id: string): Promise<string[]> => {
    const codes: string[] = []
    for (const endpoint of [foodUpdates.get, foodUpdates.apply])
      codes.push(await app.refusal(endpoint, { params: { id } }))
    return codes
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a product that is checked again', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows what changed without saving it, and saving it leaves the logged days alone', async ({
    app,
    id,
    offSays,
    check,
    nutrients,
  }) => {
    const before = await nutrients()
    const { date } = await eaten(id, { amount: 100 })
    offSays({})
    expect(await check()).toEqual({ status: 'same', changes: [] })
    offSays({ product_quantity_unit: 'ml' }, { 'energy-kcal_100g': 500 })
    expect((await check()).status, 'its values are now for another unit').toBe('units')

    offSays({}, { 'energy-kcal_100g': 500, 'saturated-fat_100g': null, 'saturated-fat_serving': null })
    const { status, changes } = await check()
    expect(status).toBe('changed')
    expect(new Set(changes)).toEqual(
      new Set([
        { code: 'energy', before: 539, after: 500 },
        { code: 'saturated_fat', before: 10.6, after: null },
      ]),
    )
    expect(await nutrients()).toEqual(before)

    const { item: food } = await app.ask(foodUpdates.apply, { params: { id } })
    expect(food).toMatchObject({ id, nutrients: { energy: 500 } })
    expect((await check()).status).toBe('same')
    const { meals } = await app.ask(diary.get, { params: { date } })
    const logged = meals.flatMap(({ entries }) => entries)
    expect(logged.map((entry) => entry.nutrients.energy)).toEqual([539])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what it has when the product is gone there or lost its values', async ({
    app,
    id,
    offSays,
    check,
    nutrients,
  }) => {
    const before = await nutrients()
    offSays({ nutriments: { proteins_100g: 1 } })
    expect(await check()).toEqual({ status: 'same', changes: [] })
    expect((await app.ask(foodUpdates.apply, { params: { id } })).item.nutrients.energy).toBe(539)
    network({ '/product/': { status: 404, body: { status: 0 } } })
    expect(await check()).toEqual({ status: 'gone', changes: [] })
    expect(await app.refusal(foodUpdates.apply, { params: { id } })).toBe('gone')
    expect(await nutrients()).toEqual(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says why nobody could tell, and asks nobody about what did not come from there', async ({
    app,
    id,
    offSays,
    nutrients,
    refusals,
  }) => {
    const before = await nutrients()
    const troubles: [Answer, string][] = [
      ['offline', 'provider_network'],
      [{ status: 429 }, 'provider_rate_limited'],
      [{ status: 503 }, 'provider_http'],
      [{ body: 'Back soon' }, 'provider_invalid_response'],
    ]
    for (const [answer, code] of troubles) {
      network({ '/product/': answer })
      expect.soft(await refusals(id), code).toEqual([code, code])
    }
    const asked = offSays({})
    tooLate()
    expect(await refusals(id), 'it does not wait for ever').toEqual(['provider_timeout', 'provider_timeout'])
    vi.restoreAllMocks()
    expect(await nutrients()).toEqual(before)

    const before2 = asked.length
    const oats = await app.stored(plain('1', 'Oats, rolled', 379))
    const own = await app.ask(foods.add, { body: { name: 'Mine', basisUnit: 'g', nutrients: { energy: 100 } } })
    for (const other of [oats, own.item.id])
      expect.soft(await refusals(other), other).toEqual(['not_refreshable', 'not_refreshable'])
    expect(await refusals('00000000-0000-4000-8000-000000000000')).toEqual(['not_found', 'not_found'])
    expect(asked).toHaveLength(before2)
  })
})
