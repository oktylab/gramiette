import { describe, expect } from 'vitest'
import { foods, type OwnFoodInput } from '@/shared/schemas/foods/foods'
import { record } from '../../../plugins/builders/foods'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('egg', async ({ app }) => {
    const id = await app.stored(
      record({
        name: 'Egg',
        category: 'eggs',
        nutrients: { energy: 143, protein: 12.6, vitamin_d: 2 },
        nutrientFlags: { vitamin_d: 'estimated' },
        density: 1.03,
        servings: [
          { id: 'p1', label: '1 large', quantity: 50, unit: 'g' },
          { id: 'p2', label: '1 medium', quantity: 44, unit: 'g' },
          { id: 'p3', label: '1 cup', quantity: 240, unit: 'ml' },
        ],
        defaultServingId: 'p2',
        ingredientsText: 'egg',
        scores: { allergens: ['eggs', 'fr:truc'], traces: ['milk'], nutriscore: 'a' },
      }),
    )
    return (await app.ask(foods.get, { params: { id } })).item
  })
  .extend('sent', (): OwnFoodInput => ({
    name: 'Egg',
    brand: null,
    barcode: null,
    imageUrl: null,
    category: 'eggs',
    basisUnit: 'g',
    nutrients: { energy: 143, protein: 12.6, vitamin_d: 2 },
    nutrientFlags: { vitamin_d: 'estimated' },
    density: 1.03,
    servings: [
      { id: 'p2', label: '1 medium', quantity: 44, unit: 'g' },
      { id: 'p1', label: '1 large', quantity: 50, unit: 'g' },
      { id: 'p3', label: '1 cup', quantity: 240, unit: 'ml' },
    ],
    packageQuantity: null,
    ingredientsText: 'egg',
  }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add and save, through the form, which shows only one portion and no density', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('copies a food whole', async ({ app, egg, sent }) => {
    const { item: copy } = await app.ask(foods.add, { body: { ...sent, copyOf: egg.id } })
    expect(copy).toMatchObject({
      source: 'user',
      category: 'eggs',
      nutrients: { energy: 143, protein: 12.6, vitamin_d: 2 },
      nutrientFlags: { vitamin_d: 'estimated' },
      density: 1.03,
      defaultServingId: 'p2',
      ingredientsText: 'egg',
    })
    expect(copy.servings).toHaveLength(3)
    expect(copy.servings).toEqual(expect.arrayContaining(egg.servings))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps what an allergic person must know, in the copy and when it is changed', async ({ app, egg, sent }) => {
    const { item: copy } = await app.ask(foods.add, { body: { ...sent, copyOf: egg.id } })
    expect(copy.scores).toEqual({ allergens: ['eggs', 'fr:truc'], traces: ['milk'] })
    const { item: changed } = await app.ask(foods.save, { params: { id: copy.id }, body: { ...sent, name: 'Ours' } })
    expect(changed.scores).toEqual(copy.scores)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes an own food and loses nothing else of it', async ({ app, sent }) => {
    const { item: own } = await app.ask(foods.add, { body: sent })
    const body = { ...sent, name: 'Our eggs' }
    const { item: changed } = await app.ask(foods.save, { params: { id: own.id }, body })
    const { updatedAt: _updatedAt, ...rest } = changed
    expect({ ...own, name: 'Our eggs' }).toMatchObject(rest)
  })
})
