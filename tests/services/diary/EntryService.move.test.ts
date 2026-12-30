import { describe, expect } from 'vitest'
import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { it as base } from './EntryService.it'

/** `called(name, mealSlot)`: an entry of that name, in breakfast if no meal is given; `move(entry, mealSlot, place)` */
const it = base
  .extend(
    'called',
    ({ log }) =>
      (name: string, mealSlot = 'breakfast'): Promise<Entry> =>
        log({ foodId: null, custom: { name, nutrients: { energy: 100 } }, mealSlot }),
  )
  .extend(
    'move',
    ({ app }) =>
      ({ id }: Entry, mealSlot: string, place: number) =>
        app.ask(diaryEntries.move, { params: { id }, body: { mealSlot, place } }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('move', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts an entry between two of another meal', async ({ called, date, move, namesOn }) => {
    const [tea] = [await called('Tea'), await called('Toast')]
    await called('Soup', 'lunch')
    await called('Bread', 'lunch')
    await move(tea, 'lunch', 1)
    expect(await namesOn(date)).toEqual([
      ['breakfast', 'Toast'],
      ['lunch', 'Soup', 'Tea', 'Bread'],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes the order in its own meal', async ({ called, date, move, namesOn }) => {
    const [, , jam] = [await called('Tea'), await called('Toast'), await called('Jam')]
    await move(jam, 'breakfast', 0)
    expect(await namesOn(date)).toEqual([['breakfast', 'Jam', 'Tea', 'Toast']])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts what is let go behind the end at the end', async ({ called, date, move, namesOn }) => {
    const tea = await called('Tea')
    await called('Soup', 'lunch')
    await move(tea, 'lunch', 9)
    expect(await namesOn(date)).toEqual([['lunch', 'Soup', 'Tea']])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a meal or an entry that is not there', async ({ app, called }) => {
    const { id } = await called('Tea')
    const gone = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    expect(await app.refusal(diaryEntries.move, { params: { id }, body: { mealSlot: 'brunch', place: 0 } })).toBe(
      'unknown_meal',
    )
    expect(await app.refusal(diaryEntries.move, { params: { id: gone }, body: { mealSlot: 'lunch', place: 0 } })).toBe(
      'not_found',
    )
  })
})
