import { describe, expect } from 'vitest'
import { favourites } from '@/contracts/favourites'
import { plain } from '../../plugins/builders/foods'
import { it } from '../../plugins/it'
import { eaten, stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists the foods that were starred, the last one first, each with how it was logged last', async ({ app }) => {
    const [oats = '', rice = ''] = await stored(plain('o', 'Oats', 380), plain('r', 'Rice', 350))
    await eaten(oats, { amount: 55, mealSlot: 'dinner' })
    expect(await app.ask(favourites.save, { params: { foodId: oats } })).toEqual({ favourite: true })
    await app.ask(favourites.save, { params: { foodId: rice } })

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
    const [foodId = ''] = await stored(plain('o', 'Oats', 380))
    await app.ask(favourites.save, { params: { foodId } })
    await app.ask(favourites.save, { params: { foodId } })
    expect((await app.ask(favourites.list, {})).items).toHaveLength(1)

    expect(await app.ask(favourites.remove, { params: { foodId } })).toEqual({ favourite: false })
    expect(await app.ask(favourites.remove, { params: { foodId } })).toEqual({ favourite: false })
    expect(await app.ask(favourites.list, {})).toEqual({ items: [] })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'nonsense'])('knows no food %s', async (foodId, { app }) => {
    expect(await app.refusal(favourites.save, { params: { foodId } })).toBe('not_found')
    expect(await app.refusal(favourites.remove, { params: { foodId } })).toBe('not_found')
  })
})
