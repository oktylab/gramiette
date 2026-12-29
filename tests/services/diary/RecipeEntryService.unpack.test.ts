import { describe, expect } from 'vitest'
import { diaryEntries } from '@/contracts/diaryEntries'
import { recipes } from '@/contracts/recipes'
import { grams, part } from '../../plugins/builders/recipes'
import { it } from '../../plugins/it/recipeEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('unpack', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts the ingredients of the portion eaten in its place, and the day adds up to the same', async ({
    rice,
    chili,
    eat,
    quick,
    lunch,
    unpack,
  }) => {
    await quick('Before')
    const entry = await eat({ recipeId: chili, amount: 2, note: 'at work', estimated: true })
    await quick('After')
    const total = (await lunch()).subtotal.totals.energy ?? 0

    await unpack(entry)

    const { entries, subtotal } = await lunch()
    // two of four portions: half
    expect(entries.map(({ name, amount, unit }) => [name, amount, unit])).toEqual([
      ['Before', 1, 'serving'],
      ['Rice', 300, 'g'],
      ['Beans', 200, 'g'],
      ['After', 1, 'serving'],
    ])
    expect(entries[1]).toMatchObject({ foodId: rice, recipeId: null, note: 'at work', estimated: true })
    expect(entries[2]?.note).toBeNull()
    expect(total).toBeCloseTo(630)
    expect(subtotal.totals.energy).toBeCloseTo(total)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('scales by weight', async ({ chili, eat, unpack }) => {
    const { entries } = await unpack(await eat({ recipeId: chili, amount: 100, unit: 'g' }))
    expect(entries.map(({ amount }) => amount)).toEqual([60, 40])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('scales by portions when the recipe has no weight', async ({ egg, saveRecipe, eat, unpack }) => {
    const omelette = await saveRecipe({
      name: 'Omelette',
      servings: 3,
      ingredients: [{ foodId: egg, amount: 6, unit: 'serving' }],
    })
    const { entries } = await unpack(await eat({ recipeId: omelette, amount: 1.5 }))
    expect(entries.map(({ amount, nutrients }) => [amount, nutrients.energy])).toEqual([[3, 210]])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes by the portion of then when the recipe lost its weight since', async ({
    app,
    rice,
    egg,
    chili,
    eat,
    unpack,
  }) => {
    // two portions of 250 g, half of the recipe
    const eaten = await eat({ recipeId: chili, amount: 500, unit: 'g' })
    const ingredients = [grams(rice, 600), { foodId: egg, amount: 6, unit: 'serving' }]
    await app.ask(recipes.change, { params: { id: chili }, body: { name: 'Fried rice', servings: 4, ingredients } })
    expect((await unpack(eaten)).entries.map(({ name, amount }) => [name, amount])).toEqual([
      ['Rice', 300],
      ['Egg', 3],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('opens one level: a recipe inside stays a recipe, and opens in turn', async ({
    egg,
    saveRecipe,
    chili,
    eat,
    lunch,
    unpack,
  }) => {
    const bowl = await saveRecipe({
      name: 'Bowl',
      servings: 2,
      ingredients: [part(chili, 500), { foodId: egg, amount: 2, unit: 'serving' }],
    })
    const { entries } = await unpack(await eat({ recipeId: bowl }))
    expect(entries.map(({ name, amount, recipeId }) => [name, amount, recipeId])).toEqual([
      ['Rice and beans', 250, chili],
      ['Egg', 1, null],
    ])

    for (const inner of entries.filter(({ recipeId }) => recipeId === chili)) await unpack(inner)
    expect((await lunch()).entries.map(({ name, amount }) => [name, amount])).toEqual([
      ['Rice', 150],
      ['Beans', 100],
      ['Egg', 1],
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a food and a deleted recipe, and leaves the day alone', async ({ app, rice, chili, eat, lunch }) => {
    const food = await eat({ foodId: rice, amount: 100, unit: 'g', sourceKind: 'search' })
    const gone = await eat({ recipeId: chili })
    await app.ask(recipes.remove, { params: { id: chili } })

    expect(await app.refusal(diaryEntries.unpack, { params: { id: food.id } })).toBe('not_a_recipe')
    expect(await app.refusal(diaryEntries.unpack, { params: { id: gone.id } })).toBe('recipe_deleted')
    expect((await lunch()).entries).toHaveLength(2)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'not-an-id'])(
    'finds nothing under the id %s',
    async (id, { app }) => {
      expect(await app.refusal(diaryEntries.unpack, { params: { id } })).toBe('not_found')
    },
  )
})
