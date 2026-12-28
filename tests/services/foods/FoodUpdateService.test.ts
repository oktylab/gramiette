import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { foods } from '@/contracts/foods'
import { type FoodCheck, foodUpdates } from '@/contracts/foodUpdates'
import type { NutrientMap } from '@/domain/nutrients'
import { openScope } from '@/entrypoints/api/database'
import { diaryEntries } from '@/models/diaryEntries'
import { plain } from '../../builders/foods'
import { offFood, recordedProduct, type Told } from '../../builders/offProducts'
import { type Asked, network } from '../../stubs/network'
import { openApp } from '../../support/openApp'
import { eaten, stored } from '../../support/person'

const NOBODY = '00000000-0000-4000-8000-000000000000'
const CODE = '3017620422003'
const NUTELLA = recordedProduct('off-3017620422003.json')

// Open Food Facts answers with this product, changed as told; null: it has no such product.
function offSays(change: Told | null, values: Told = {}): Asked[] {
  const product = { ...NUTELLA, ...change, nutriments: { ...z.looseObject({}).parse(NUTELLA.nutriments), ...values } }
  return network({ '/product/': change ? { body: { status: 1, product } } : { status: 404, body: { status: 0 } } })
}

describe('FoodUpdateService', () => {
  const app = openApp()

  async function spread(): Promise<string> {
    const [id = ''] = await stored(offFood({ ...NUTELLA, code: CODE }))
    return id
  }
  const check = (id: string): Promise<FoodCheck> => app.ask(foodUpdates.check, { params: { id } })
  const nutrients = async (id: string): Promise<NutrientMap> =>
    (await app.ask(foods.get, { params: { id } })).food.nutrients

  it('says nothing changed when nothing did', async () => {
    const id = await spread()
    offSays({})
    expect(await check(id)).toEqual({ status: 'same', changes: [] })
  })

  it('shows what changed without saving it, and saving it leaves the logged days alone', async () => {
    const id = await spread()
    const before = await nutrients(id)
    await eaten(id, { amount: 100 })
    offSays({}, { 'energy-kcal_100g': 500, 'saturated-fat_100g': null, 'saturated-fat_serving': null })
    const { status, changes } = await check(id)
    expect(status).toBe('changed')
    expect(changes).toHaveLength(2)
    expect(changes).toEqual(
      expect.arrayContaining([
        { code: 'energy', before: before.energy, after: 500 },
        { code: 'saturated_fat', before: before.saturated_fat, after: null },
      ]),
    )
    expect(await nutrients(id)).toEqual(before)

    const { food } = await app.ask(foodUpdates.save, { params: { id } })
    expect(food).toMatchObject({ id, nutrients: { energy: 500 } })
    expect((await check(id)).status).toBe('same')
    const logged = await (await openScope()).db.select().from(diaryEntries)
    expect(logged.map((entry) => entry.nutrients.energy)).toEqual([before.energy])
  })

  it('says so when the values are now per another unit', async () => {
    const id = await spread()
    offSays({ product_quantity_unit: 'ml' }, { 'energy-kcal_100g': 500 })
    expect((await check(id)).status).toBe('units')
  })

  it('takes nothing from a record that lost its energy', async () => {
    const id = await spread()
    const { energy } = await nutrients(id)
    network({ '/product/': { body: { status: 1, product: { ...NUTELLA, nutriments: { proteins_100g: 1 } } } } })
    expect(await check(id)).toEqual({ status: 'same', changes: [] })
    expect((await app.ask(foodUpdates.save, { params: { id } })).food.nutrients.energy).toBe(energy)
  })

  it('keeps a product that is gone there', async () => {
    const id = await spread()
    offSays(null)
    expect(await check(id)).toEqual({ status: 'gone', changes: [] })
    expect(await app.refusal(foodUpdates.save, { params: { id } })).toBe('gone')
    expect(await nutrients(id)).not.toEqual({})
  })

  it('fails offline and changes nothing', async () => {
    const id = await spread()
    const before = await nutrients(id)
    network({ '/product/': 'offline' })
    for (const endpoint of [foodUpdates.check, foodUpdates.save])
      expect(await app.refusal(endpoint, { params: { id } })).toBe('provider_network')
    expect(await nutrients(id)).toEqual(before)
  })

  it('asks nobody about a food that did not come from there', async () => {
    const asked = offSays({})
    const [oats = ''] = await stored(plain('1', 'Oats, rolled', 379))
    const own = await app.ask(foods.save, { body: { name: 'Mine', basisUnit: 'g', nutrients: { energy: 100 } } })
    for (const id of [oats, own.food.id])
      for (const endpoint of [foodUpdates.check, foodUpdates.save])
        expect(await app.refusal(endpoint, { params: { id } })).toBe('not_refreshable')
    expect(await app.refusal(foodUpdates.check, { params: { id: NOBODY } })).toBe('not_found')
    expect(asked).toEqual([])
  })
})
