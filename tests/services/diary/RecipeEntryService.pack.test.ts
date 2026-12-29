import { assert, describe, expect } from 'vitest'
import { diaryEntries, type Entry, type Unpacked } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'
import { it as base } from '../../plugins/it/recipeEntries'

type Undo = Sent<typeof diaryEntries.pack>['body']

/** `undoOf(unpacked)`: what packs again what the app answered */
const it = base.extend('undoOf', () => ({ was, entries }: Unpacked): Undo => {
  assert(was.snapshot.source === 'recipe' && was.snapshot.recipeId, 'only a recipe was unpacked')
  const { recipeId } = was.snapshot
  const snapshot = { ...was.snapshot, foodId: null, recipeId, source: 'recipe' as const, packageQuantity: null }
  return { was: { ...was, snapshot }, entryIds: entries.map(({ id }) => id) }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('pack', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts back the very entry, with the numbers it was logged with, once', async ({
    app,
    egg,
    chili,
    eat,
    quick,
    lunch,
    unpack,
    undoOf,
  }) => {
    await quick('Before')
    const entry = await eat({ recipeId: chili, amount: 1.5, note: 'at work' })
    await quick('After')
    const before = await lunch()
    const undo = undoOf(await unpack(entry))
    // the recipe changes in between: what was eaten did not
    await app.ask(recipes.change, {
      params: { id: chili },
      body: { name: 'Other', servings: 1, ingredients: [{ foodId: egg, amount: 1, unit: 'serving' }] },
    })

    await app.ask(diaryEntries.pack, { body: undo })

    const withoutPlace = (entries: Entry[]): Entry[] => entries.map((each) => ({ ...each, position: 0, updatedAt: '' }))
    expect(withoutPlace((await lunch()).entries)).toEqual(withoutPlace(before.entries))

    expect(await app.refusal(diaryEntries.pack, { body: undo })).toBe('not_found')
    expect((await lunch()).entries).toHaveLength(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works when the recipe is gone since', async ({ app, chili, eat, lunch, unpack, undoOf }) => {
    const entry = await eat({ recipeId: chili })
    const undo = undoOf(await unpack(entry))
    await app.ask(recipes.remove, { params: { id: chili } })

    await app.ask(diaryEntries.pack, { body: undo })

    const { entries, subtotal } = await lunch()
    expect(entries).toMatchObject([{ id: entry.id, name: 'Rice and beans', recipeId: null }])
    expect(subtotal.totals.energy).toBeCloseTo(305)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses what unpacking never answered, and leaves the day alone', async ({
    app,
    chili,
    eat,
    quick,
    lunch,
    unpack,
    undoOf,
  }) => {
    const entry = await eat({ recipeId: chili })
    const stays = await quick('Stays')
    const { was, entryIds } = undoOf(await unpack(entry))
    const { entries } = await lunch()

    const refusal = (body: object): Promise<string> => app.refusal(diaryEntries.pack, { body })
    const oddSnapshot = { ...was.snapshot, nutrients: { energy: 'a lot' } }
    expect(await refusal({ was, entryIds: [] })).toBe('invalid_input')
    expect(await refusal({ was: { ...was, amount: -1 }, entryIds })).toBe('invalid_input')
    expect(await refusal({ was: { ...was, snapshot: oddSnapshot }, entryIds })).toBe('invalid_input')
    expect(await refusal({ was: { ...was, id: stays.id }, entryIds })).toBe('meal_changed')
    expect((await lunch()).entries).toEqual(entries)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a volume of what is weighed', { unit: 'ml' }, 'needs_density'],
    ['a portion the recipe did not have', { unit: 'serving:odd' }, 'no_serving'],
    ['a unit it does not know', { unit: 'stones' }, 'unknown_unit'],
  ] as const)(
    'refuses %s, and leaves the day alone',
    async ([, odd, code], { app, chili, eat, lunch, unpack, undoOf }) => {
      const { was, entryIds } = undoOf(await unpack(await eat({ recipeId: chili })))
      expect(await app.refusal(diaryEntries.pack, { body: { was: { ...was, ...odd }, entryIds } })).toBe(code)
      expect((await lunch()).entries.map(({ name }) => name)).toEqual(['Rice', 'Beans'])
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses grams of a recipe that has no weight', async ({ app, egg, saveRecipe, eat, unpack, undoOf }) => {
    const ingredients = [{ foodId: egg, amount: 6, unit: 'serving' }]
    const omelette = await saveRecipe({ name: 'Omelette', servings: 3, ingredients })
    const { was, entryIds } = undoOf(await unpack(await eat({ recipeId: omelette })))
    const body = { was: { ...was, unit: 'g' }, entryIds }
    expect(await app.refusal(diaryEntries.pack, { body })).toBe('serving_basis')
  })
})
