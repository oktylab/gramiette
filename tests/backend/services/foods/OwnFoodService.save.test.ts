import { describe, expect } from 'vitest'
import { diary } from '@/shared/schemas/diary/diary'
import { favourites } from '@/shared/schemas/foods/favourites'
import { foods } from '@/shared/schemas/foods/foods'
import { eaten } from '../../../plugins/person'
import { it } from './OwnFoodService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([undefined, null])(
    'keeps the ingredients of a food when it is changed and %s is said of them',
    async (none, { app, typed }) => {
      const { item: food } = await app.ask(foods.add, { body: typed({ ingredientsText: 'flour, carrots' }) })
      const body = typed({ name: 'Glazed carrot muffin', ingredientsText: none })
      const { item: changed } = await app.ask(foods.save, { params: { id: food.id }, body })
      expect(changed).toMatchObject({ name: 'Glazed carrot muffin', ingredientsText: 'flour, carrots' })
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves the days alone that a food was eaten on, whatever becomes of it', async ({ app, typed, found }) => {
    const { id } = (await app.ask(foods.add, { body: typed() })).item
    const { date } = await eaten(id, { amount: 75 })
    const energyOfTheDay = async (): Promise<number | undefined> =>
      (await app.ask(diary.get, { params: { date } })).totals.totals.energy
    expect(await energyOfTheDay()).toBe(240)

    const richer = typed({ name: 'Carrot muffin with nuts', nutrients: { energy: 410, fat: 21 } })
    const { item: food } = await app.ask(foods.save, { params: { id }, body: richer })
    expect(food).toMatchObject({ id, name: 'Carrot muffin with nuts', nutrients: { energy: 410, fat: 21 } })
    await app.ask(foods.remove, { params: { id } })

    expect(await energyOfTheDay()).toBe(240)
    expect(await found({ q: 'muffin' })).toEqual([])
    expect((await app.ask(foods.get, { params: { id } })).item.archivedAt).toMatch(/^\d{4}-/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a barcode another food has, one that is none, and a food without energy', async ({
    app,
    typed,
    code,
    syrup: _syrup,
  }) => {
    const { id } = (await app.ask(foods.add, { body: typed() })).item
    for (const [wrong, refusal] of [
      [{ barcode: code }, 'barcode_exists'],
      [{ barcode: '123' }, 'invalid_barcode'],
      [{ nutrients: { protein: 1 } }, 'energy_required'],
    ] as const)
      expect(await app.refusal(foods.save, { params: { id }, body: typed(wrong) })).toBe(refusal)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('frees the barcode that a change takes away', async ({ app, typed, scanned, code }) => {
    const { item: food } = await app.ask(foods.add, { body: typed({ barcode: code }) })
    await app.ask(foods.save, { params: { id: food.id }, body: typed() })
    expect(await scanned(code)).toBeUndefined()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save, remove and restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes nothing in the catalogue, and knows no food that is not here', async ({ app, typed, syrup }) => {
    for (const id of [syrup, '00000000-0000-4000-8000-000000000000', 'nonsense']) {
      expect(await app.refusal(foods.save, { params: { id }, body: typed() }), id).toBe('not_found')
      expect(await app.refusal(foods.remove, { params: { id } }), id).toBe('not_found')
      expect(await app.refusal(foods.restore, { params: { id } }), id).toBe('not_found')
    }
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('restore', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('brings a deleted food back into every list, its barcode too, and twice is as good as once', async ({
    app,
    typed,
    found,
    scanned,
    code,
  }) => {
    const { id } = (await app.ask(foods.add, { body: typed({ barcode: code }) })).item
    await app.ask(favourites.save, { params: { id: id } })
    await app.ask(foods.remove, { params: { id } })
    expect(await found({ q: 'muffin' })).toEqual([])
    expect(await found({ archived: 'true' })).toEqual(['Carrot muffin'])

    const { item: back } = await app.ask(foods.restore, { params: { id } })
    expect(back).toMatchObject({ id, archivedAt: null })
    expect(await found({ q: 'muffin' })).toEqual(['Carrot muffin'])
    expect(await found({ archived: 'true' })).toEqual([])
    expect(await scanned(code)).toBe(id)
    expect((await app.ask(favourites.list, {})).items.map((item) => item.id)).toEqual([id])
    expect(await app.ask(foods.restore, { params: { id } })).toEqual({ item: back })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not bring back a food whose barcode another one of yours has by now', async ({ app, typed, code }) => {
    const { item: food } = await app.ask(foods.add, { body: typed({ barcode: code }) })
    await app.ask(foods.remove, { params: { id: food.id } })
    await app.ask(foods.add, { body: typed({ name: 'New muffin', barcode: code }) })
    expect(await app.refusal(foods.restore, { params: { id: food.id } })).toBe('barcode_exists')
  })
})
