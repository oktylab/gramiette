import { describe, expect } from 'vitest'
import { z } from 'zod'
import { diary } from '@/contracts/diary'
import { foods } from '@/contracts/foods'
import { foodUpdates } from '@/contracts/foodUpdates'
import { plain } from '../../plugins/builders/foods'
import { offFood, recordedProduct, type Told } from '../../plugins/builders/offProducts'
import { it as base } from '../../plugins/it'
import { eaten, stored } from '../../plugins/person'
import { network } from '../../plugins/stubs/network'
import { tooLate } from '../../plugins/stubs/tooLate'

/**
 * `nutella`: the product as it was recorded; `id`: the food made of it, on the phone; `offSays(change, values)`: Open Food
 * Facts answers with the product, changed as told; `check()`: what is new about it; `nutrients()`: what the phone has
 */
const it = base
  .extend('nutella', () => recordedProduct('off-3017620422003.json'))
  .extend('id', async ({ app: _app, nutella }) => {
    const [id = ''] = await stored(offFood({ ...nutella, code: '3017620422003' }))
    return id
  })
  .extend('offSays', ({ nutella }) => (change: Told, values: Told = {}) => {
    const nutriments = { ...z.looseObject({}).parse(nutella.nutriments), ...values }
    return network({ '/product/': { body: { status: 1, product: { ...nutella, ...change, nutriments } } } })
  })
  .extend(
    'check',
    ({ app, id }) =>
      () =>
        app.ask(foodUpdates.check, { params: { id } }),
  )
  .extend(
    'nutrients',
    ({ app, id }) =>
      async () =>
        (await app.ask(foods.get, { params: { id } })).food.nutrients,
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('check', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing changed when nothing did', async ({ offSays, check }) => {
    offSays({})
    expect(await check()).toEqual({ status: 'same', changes: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says so when the values are now per another unit', async ({ offSays, check }) => {
    offSays({ product_quantity_unit: 'ml' }, { 'energy-kcal_100g': 500 })
    expect((await check()).status).toBe('units')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('check, then save', () => {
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
    offSays({}, { 'energy-kcal_100g': 500, 'saturated-fat_100g': null, 'saturated-fat_serving': null })
    const { status, changes } = await check()
    expect(status).toBe('changed')
    expect(changes).toHaveLength(2)
    expect(changes).toEqual(
      expect.arrayContaining([
        { code: 'energy', before: before.energy, after: 500 },
        { code: 'saturated_fat', before: before.saturated_fat, after: null },
      ]),
    )
    expect(await nutrients()).toEqual(before)

    const { food } = await app.ask(foodUpdates.save, { params: { id } })
    expect(food).toMatchObject({ id, nutrients: { energy: 500 } })
    expect((await check()).status).toBe('same')
    const { meals } = await app.ask(diary.day, { params: { date } })
    const logged = meals.flatMap(({ entries }) => entries)
    expect(logged.map((entry) => entry.nutrients.energy)).toEqual([before.energy])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes nothing from a record that lost its energy', async ({ app, nutella, id, check, nutrients }) => {
    const { energy } = await nutrients()
    network({ '/product/': { body: { status: 1, product: { ...nutella, nutriments: { proteins_100g: 1 } } } } })
    expect(await check()).toEqual({ status: 'same', changes: [] })
    expect((await app.ask(foodUpdates.save, { params: { id } })).food.nutrients.energy).toBe(energy)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a product that is gone there', async ({ app, id, check, nutrients }) => {
    network({ '/product/': { status: 404, body: { status: 0 } } })
    expect(await check()).toEqual({ status: 'gone', changes: [] })
    expect(await app.refusal(foodUpdates.save, { params: { id } })).toBe('gone')
    expect(await nutrients()).not.toEqual({})
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fails offline and changes nothing', async ({ app, id, nutrients }) => {
    const before = await nutrients()
    network({ '/product/': 'offline' })
    for (const endpoint of [foodUpdates.check, foodUpdates.save])
      expect(await app.refusal(endpoint, { params: { id } })).toBe('provider_network')
    expect(await nutrients()).toEqual(before)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['is asked too often', { status: 429 }, 'provider_rate_limited'],
    ['is out of order', { status: 503 }, 'provider_http'],
    ['answers with a page', { body: 'Back soon' }, 'provider_invalid_response'],
  ] as const)('says so when the service %s', async ([, answer, refusal], { app, id }) => {
    network({ '/product/': answer })
    for (const endpoint of [foodUpdates.check, foodUpdates.save])
      expect(await app.refusal(endpoint, { params: { id } })).toBe(refusal)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not wait for ever', async ({ app, id, offSays }) => {
    offSays({})
    tooLate()
    for (const endpoint of [foodUpdates.check, foodUpdates.save])
      expect(await app.refusal(endpoint, { params: { id } })).toBe('provider_timeout')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks nobody about a food that did not come from there', async ({ app, offSays }) => {
    const asked = offSays({})
    const [oats = ''] = await stored(plain('1', 'Oats, rolled', 379))
    const own = await app.ask(foods.save, { body: { name: 'Mine', basisUnit: 'g', nutrients: { energy: 100 } } })
    for (const id of [oats, own.food.id])
      for (const endpoint of [foodUpdates.check, foodUpdates.save])
        expect(await app.refusal(endpoint, { params: { id } })).toBe('not_refreshable')
    const nobodys = '00000000-0000-4000-8000-000000000000'
    for (const endpoint of [foodUpdates.check, foodUpdates.save])
      expect(await app.refusal(endpoint, { params: { id: nobodys } })).toBe('not_found')
    expect(asked).toEqual([])
  })
})
