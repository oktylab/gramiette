import { describe, expect, it } from 'vitest'
import { favourites } from '@/contracts/favourites'
import { plain } from '../../builders/foods'
import { openApp } from '../../support/openApp'
import { eaten, stored } from '../../support/person'

const NOBODY = '00000000-0000-4000-8000-000000000000'
const OATS = plain('o', 'Oats', 380)
const RICE = plain('r', 'Rice', 350)

describe('FavouriteService', () => {
  const app = openApp()

  it('lists the foods that were starred, the last one first, each with how it was logged last', async () => {
    const [oats = '', rice = ''] = await stored(OATS, RICE)
    await eaten(oats, { amount: 55, mealSlot: 'dinner' })
    expect(await app.ask(favourites.save, { params: { foodId: oats } })).toEqual({ favourite: true })
    await app.ask(favourites.save, { params: { foodId: rice } })

    const { items } = await app.ask(favourites.list, {})
    expect(items.map(({ name, last }) => [name, last])).toEqual([
      ['Rice', null],
      ['Oats', { amount: 55, unit: 'g', mealSlot: 'dinner' }],
    ])
  })

  it('takes a star twice as once, and a missing one away without a word', async () => {
    const [foodId = ''] = await stored(OATS)
    await app.ask(favourites.save, { params: { foodId } })
    await app.ask(favourites.save, { params: { foodId } })
    expect((await app.ask(favourites.list, {})).items).toHaveLength(1)

    expect(await app.ask(favourites.remove, { params: { foodId } })).toEqual({ favourite: false })
    expect(await app.ask(favourites.remove, { params: { foodId } })).toEqual({ favourite: false })
    expect(await app.ask(favourites.list, {})).toEqual({ items: [] })
  })

  it.each([NOBODY, 'nonsense'])('knows no food %s', async (foodId) => {
    expect(await app.refusal(favourites.save, { params: { foodId } })).toBe('not_found')
    expect(await app.refusal(favourites.remove, { params: { foodId } })).toBe('not_found')
  })
})
