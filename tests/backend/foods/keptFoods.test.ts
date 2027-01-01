import { describe, expect } from 'vitest'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { favourites } from '@/shared/schemas/foods/favourites'
import { type ServingInput, servings } from '@/shared/schemas/foods/servings'
import { plain, record } from '../../plugins/builders/foods'
import { it as base } from '../../plugins/it'
import { eaten, stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('butter', ({ app }) => app.stored(plain('b', 'Peanut butter', 600)))
  .extend('juice', ({ app }) => app.stored(plain('j', 'Juice', 45, { basisUnit: 'ml' })))
  .extend('heapedSpoon', ({ butter }) => (more: Partial<ServingInput> = {}): ServingInput => ({
    foodId: butter,
    label: 'heaped spoon',
    quantity: 25,
    unit: 'g',
    ...more,
  }))
  .extend('make', ({ app, heapedSpoon }) => async (more?: Partial<ServingInput>): Promise<string> => {
    return (await app.ask(servings.add, { body: heapedSpoon(more) })).item.id
  })
  .extend('sizes', ({ app }) => async (): Promise<string[]> => {
    const { items } = await app.ask(servings.list, {})
    return items.map(({ label, quantity, unit }) => `${label}: ${quantity} ${unit}`).toSorted()
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a person keeps with a food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a star, the last one first, taken twice as once and away without a word', async ({ app }) => {
    const [oats = '', rice = ''] = await stored(plain('o', 'Oats', 380), plain('r', 'Rice', 350))
    await eaten(oats, { amount: 55, mealSlot: 'dinner' })
    const starred = async (): Promise<unknown[]> =>
      (await app.ask(favourites.list, {})).items.map(({ name, last }) => [name, last])
    for (const id of [oats, rice, oats]) await app.ask(favourites.save, { params: { id } })
    const withLast = ['Oats', { amount: 55, unit: 'g', mealSlot: 'dinner' }]
    expect(await starred()).toEqual([['Rice', null], withLast])
    for (let i = 0; i < 2; i++) await app.ask(favourites.remove, { params: { id: rice } })
    expect(await starred()).toEqual([withLast])

    for (const id of ['00000000-0000-4000-8000-000000000000', 'nonsense']) {
      expect.soft(await app.refusal(favourites.save, { params: { id } }), id).toBe('not_found')
      expect.soft(await app.refusal(favourites.remove, { params: { id } }), id).toBe('not_found')
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a portion of their own, by which it is eaten, also once the portion is gone', async ({
    app,
    butter,
    make,
    sizes,
  }) => {
    const id = await make()
    const thin = await make({ label: 'thin layer', quantity: 8 })
    expect(await make({ quantity: 30 }), 'the same name with another size').toBe(id)
    expect(await sizes()).toEqual(['heaped spoon: 30 g', 'thin layer: 8 g'])
    const { text } = await app.file(dataFiles.export, {})
    const kept = { foodId: butter, starredAt: null, servings: [{ label: 'heaped spoon', quantity: 30 }, {}] }
    expect(JSON.parse(text), 'it leaves the phone with the rest').toMatchObject({ keptFoods: [kept] })

    const entry = await eaten(butter, { amount: 2, unit: `serving:${id}` })
    expect(entry).toMatchObject({ equivalentQuantity: 60, equivalentUnit: 'g', nutrients: { energy: 360 } })
    await app.ask(servings.remove, { params: { id } })
    const half = await app.ask(diaryEntries.change, { params: { id: entry.id }, body: { amount: 0.5 } })
    expect(half.item.nutrients).toEqual({ energy: 90 })
    await expect(eaten(butter, { unit: `serving:${id}` })).rejects.toMatchObject({ code: 'no_serving' })
    await app.ask(servings.remove, { params: { id: thin.replace(/^u-/, '') } })
    expect(await sizes()).toEqual([])
    for (const gone of [id, thin, 'u-', 'spoon'])
      expect.soft(await app.refusal(servings.remove, { params: { id: gone } }), gone).toBe('not_found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is at most ten portions for each food, in a unit the food is measured by', async ({
    app,
    juice,
    heapedSpoon,
    make,
    sizes,
  }) => {
    const refused = (more: object): Promise<string> =>
      app.refusal(servings.add, { body: { ...heapedSpoon(), ...more } })
    expect(await refused({ unit: 'ml' })).toBe('unit_mismatch')
    expect(await refused({ foodId: juice })).toBe('unit_mismatch')
    await make({ foodId: juice, label: 'bottle', quantity: 330, unit: 'ml' })
    await stored(record({ sourceId: 'j', name: 'Juice', basisUnit: 'ml', nutrients: { energy: 45 }, density: 1.05 }))
    await make({ foodId: juice, label: 'carton', quantity: 210 })
    expect(await sizes(), 'weighed too, once its density is known').toEqual(['bottle: 330 ml', 'carton: 210 g'])

    const ids: string[] = []
    for (const n of Array(10).keys()) ids.push(await make({ label: `spoon ${n}` }))
    expect(await refused({})).toBe('too_many')
    expect(await make({ label: 'spoon 3', quantity: 31 }), 'another size is no other portion').toBe(ids[3])
    expect(await sizes()).toContain('spoon 3: 31 g')
    await make({ foodId: juice, label: 'glass', unit: 'ml' })

    const wrong = [
      { label: '   ' },
      { label: 'a'.repeat(41) },
      { quantity: 0 },
      { quantity: 10_000.5 },
      { unit: 'cup' },
      { foodId: 'butter' },
    ]
    for (const part of wrong) expect.soft(await refused(part), JSON.stringify(part)).toBe('invalid_input')
    expect(await refused({ foodId: crypto.randomUUID() })).toBe('not_found')
  })
})
