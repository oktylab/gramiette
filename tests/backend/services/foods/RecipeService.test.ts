import { describe, expect } from 'vitest'
import { foods } from '@/shared/schemas/foods/foods'
import { recipes } from '@/shared/schemas/foods/recipes'
import { EGG } from '../../../plugins/builders/foods'
import { recipeWeight } from '@/shared/calculations/foods/recipeSums'
import { energyFor, grams } from '../../../plugins/builders/recipes'
import { it } from './RecipeService.it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works its numbers out from the ingredients', async ({ pasta, milk, add }) => {
    const dish = await add('Creamy pasta', [grams(pasta, 80), { foodId: milk, amount: 300, unit: 'ml' }], {
      servings: 2,
    })
    expect(energyFor(dish, 2)).toBeCloseTo(280 + 192)
    expect(energyFor(dish)).toBeCloseTo(236)
    expect(recipeWeight(dish)).toBeCloseTo(389)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the weight as cooked when it is given', async ({ pasta, add }) => {
    const recipe = await add('Pasta', [grams(pasta, 100)], { cookedWeightG: 250, notes: 'Salt the water' })
    expect(recipe).toMatchObject({ recipe: { cookedWeightG: 250, notes: 'Salt the water' } })
    expect(recipeWeight(recipe)).toBeCloseTo(250)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses an ingredient that is nothing, or not there', async ({ app, tomato, add }) => {
    const { id } = await add('A', [grams(tomato, 100)])
    const refusal = (ingredient: object): Promise<string> =>
      app.refusal(recipes.add, { body: { name: 'X', servings: 1, ingredients: [ingredient] } })
    expect(await refusal({ foodId: null, amount: 1, unit: 'g' })).toBe('invalid_input')
    expect(await refusal(grams(id, 0))).toBe('invalid_input')
    expect(await refusal(grams('00000000-0000-4000-8000-000000000000', 1))).toBe('not_found')
    expect(await refusal({ foodId: id, amount: 1, unit: 'ml' })).toBe('needs_density')
    expect((await app.ask(foods.own, {})).items).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['no name', { name: ' ' }],
    ['no portions', { servings: 0 }],
    ['more than 100 portions', { servings: 101 }],
    ['no ingredients', { ingredients: [] }],
    ['a weight of nothing', { cookedWeightG: 0 }],
  ] as const)('refuses %s', async ([, wrong], { app, tomato }) => {
    const body = { name: 'X', servings: 1, ingredients: [grams(tomato, 1)], ...wrong }
    expect(await app.refusal(recipes.add, { body })).toBe('invalid_input')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['serving', 'no_serving'],
    ['package', 'no_serving'],
    ['handful', 'unknown_unit'],
  ] as const)('refuses a food in the unit %s, which it does not have', async ([unit, code], { app, tomato }) => {
    const body = { name: 'X', servings: 1, ingredients: [{ foodId: tomato, amount: 1, unit }] }
    expect(await app.refusal(recipes.add, { body })).toBe(code)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes the whole recipe, and shows the one changed last first', async ({ app, pasta, milk, add, change }) => {
    const first = await add('First', [grams(pasta, 100)], { cookedWeightG: 250, notes: 'x' })
    await add('Second', [grams(pasta, 100)])

    const changed = await change(first.id, 'Milk', [{ foodId: milk, amount: 250, unit: 'ml' }], 2)
    expect(changed).toMatchObject({
      id: first.id,
      name: 'Milk',
      recipe: { servings: 2, cookedWeightG: null, notes: null },
    })
    expect(energyFor(changed, 2)).toBeCloseTo(160)
    expect(changed.recipe.ingredients.map(({ snapshot }) => snapshot.name)).toEqual(['Milk'])

    const { items } = await app.ask(foods.own, {})
    expect(items).toMatchObject([{ ...changed, last: null }, { name: 'Second' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['pasta by the cup', 'pasta', 'cup', 'needs_density'],
    ['pasta by the portion', 'pasta', 'serving', 'no_serving'],
    ['pasta by the handful', 'pasta', 'handful', 'unknown_unit'],
    ['an egg by weight', 'egg', 'g', 'serving_basis'],
  ] as const)('refuses %s, and changes nothing', async ([, food, unit, code], { app, pasta, add, read }) => {
    const egg = await app.stored(EGG)
    const recipe = await add('Pasta', [grams(pasta, 100)])
    const ingredients = [{ foodId: { pasta, egg }[food], amount: 1, unit }]
    const body = { name: 'Bad', servings: 1, ingredients }
    expect(await app.refusal(recipes.save, { params: { id: recipe.id }, body })).toBe(code)
    expect(await read(recipe.id)).toEqual(recipe)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save, get and remove', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'not-an-id'])(
    'finds nothing under the id %s',
    async (id, { app, tomato }) => {
      const params = { id }
      const body = { name: 'X', servings: 1, ingredients: [grams(tomato, 1)] }
      expect(await app.refusal(foods.get, { params })).toBe('not_found')
      expect(await app.refusal(recipes.save, { params, body })).toBe('not_found')
      expect(await app.refusal(foods.remove, { params })).toBe('not_found')
    },
  )
})
