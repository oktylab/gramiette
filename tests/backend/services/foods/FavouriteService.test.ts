import { describe, expect } from 'vitest'
import { favourites } from '@/shared/schemas/foods/favourites'
import { plain } from '../../../plugins/builders/foods'
import { it } from '../../../plugins/it'
import { eaten, stored } from '../../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists the foods that were starred, the last one first, each with how it was logged last', async ({ app }) => {
    const [oats = '', rice = ''] = await stored(plain('o', 'Oats', 380), plain('r', 'Rice', 350))
    await eaten(oats, { amount: 55, mealSlot: 'dinner' })
    expect(await app.ask(favourites.save, { params: { id: oats } })).toEqual({ ok: true })
    await app.ask(favourites.save, { params: { id: rice } })

    const { items } = await app.ask(favourites.list, {})
    expect(items.map(({ name, last }) => [name, last])).toEqual([
      ['Rice', null],
      ['Oats', { amount: 55, unit: 'g', mealSlot: 'dinner' }],
    ])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save and remove', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a star twice as once, and a missing one away without a word', async ({ app }) => {
    const foodId = await app.stored(plain('o', 'Oats', 380))
    await app.ask(favourites.save, { params: { id: foodId } })
    await app.ask(favourites.save, { params: { id: foodId } })
    expect((await app.ask(favourites.list, {})).items).toHaveLength(1)

    expect(await app.ask(favourites.remove, { params: { id: foodId } })).toEqual({ ok: true })
    expect(await app.ask(favourites.remove, { params: { id: foodId } })).toEqual({ ok: true })
    expect(await app.ask(favourites.list, {})).toEqual({ items: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'nonsense'])('knows no food %s', async (foodId, { app }) => {
    expect(await app.refusal(favourites.save, { params: { id: foodId } })).toBe('not_found')
    expect(await app.refusal(favourites.remove, { params: { id: foodId } })).toBe('not_found')
  })
})
