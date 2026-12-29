import { describe, expect } from 'vitest'
import { dataFiles } from '@/contracts/dataFiles'
import { diaryEntries } from '@/contracts/diaryEntries'
import { foods } from '@/contracts/foods'
import { profile } from '@/contracts/profile'
import { plain, record } from '../../plugins/builders/foods'
import { it } from '../../plugins/it/entries'
import { stored } from '../../plugins/person'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('add', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works out the nutrients of a serving', async ({ log }) => {
    const entry = await log({})

    expect(entry.nutrients.energy).toBeCloseTo(560)
    expect(entry).toMatchObject({ equivalentQuantity: 160, equivalentUnit: 'g', sourceKind: 'search', position: 0 })
    expect(entry.snapshot.license).toBe('CC0-1.0')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a measured zero apart from what nobody knows', async ({ log }) => {
    const [water] = await stored(record({ name: 'Water', basisUnit: 'ml', nutrients: { energy: 0 } }))
    const { nutrients } = await log({ foodId: water, amount: 500, unit: 'ml' })
    expect(nutrients).toEqual({ energy: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts each entry after the last one of its meal', async ({ log }) => {
    await log({})
    expect((await log({})).position).toBe(1)
    expect((await log({ mealSlot: 'lunch' })).position).toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes numbers that belong to no food, and drops nutrients it does not know', async ({ log }) => {
    const entry = await log({
      foodId: null,
      custom: { name: '  Wedding cake ', nutrients: { energy: 430, magic: 3 } },
      sourceKind: 'custom',
      estimated: true,
      note: 'two slices',
    })
    expect(entry).toMatchObject({
      foodId: null,
      recipeId: null,
      name: 'Wedding cake',
      nutrients: { energy: 430 },
      estimated: true,
      note: 'two slices',
      snapshot: { source: 'custom', basisUnit: 'serving' },
    })
    expect(entry.nutrients).not.toHaveProperty('magic')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('logs the name in the language of the person, and the food keeps its own', async ({ app, log }) => {
    const [chicken = ''] = await stored(
      plain('100', 'Chicken breast, raw', 110, { names: { fr: 'Poulet, blanc, cru' } }),
    )
    await app.ask(profile.change, { body: { locale: 'fr' } })
    expect((await log({ foodId: chicken, amount: 100, unit: 'g' })).name).toBe('Poulet, blanc, cru')
    expect((await app.ask(foods.get, { params: { id: chicken } })).food.name).toBe('Chicken breast, raw')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a unit that needs a density', { amount: 100, unit: 'ml' }, 'needs_density'],
    ['a unit it does not know', { unit: 'stones' }, 'unknown_unit'],
    ['a portion the food does not have', { unit: 'serving:odd' }, 'no_serving'],
    ['a meal the person does not have', { mealSlot: 'brunch' }, 'unknown_meal'],
    [
      'grams of what is only counted',
      { foodId: null, custom: { name: 'Cake', nutrients: { energy: 430 } }, unit: 'g' },
      'serving_basis',
    ],
    ['nothing to log', { foodId: null }, 'nothing_to_log'],
    ['a food that is not there', { foodId: '00000000-0000-4000-8000-000000000000' }, 'not_found'],
    ['a recipe that is not there', { foodId: null, recipeId: '00000000-0000-4000-8000-000000000000' }, 'not_found'],
    ['an amount of 0', { amount: 0 }, 'invalid_input'],
    ['an amount above 100000', { amount: 100_001 }, 'invalid_input'],
    ['a note of 501 letters', { note: 'x'.repeat(501) }, 'invalid_input'],
    ['a source of the past', { sourceKind: 'ai_photo' }, 'invalid_input'],
  ] as const)('refuses %s', async ([, entry, code], { app, date, foodId }) => {
    const body = { date, mealSlot: 'breakfast', foodId, amount: 1, unit: 'serving', ...entry }
    expect(await app.refusal(diaryEntries.add, { body })).toBe(code)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses a recipe that came without portions in a file', async ({ app, date }) => {
    const recipeId = '00000000-0000-4000-8000-000000000001'
    const soup = { id: recipeId, name: 'Soup', servings: 0, ingredients: [] }
    await app.ask(dataFiles.import, { body: { format: 'portion-export', version: 2, profile: {}, recipes: [soup] } })
    const body = { date, mealSlot: 'breakfast', recipeId, amount: 1, unit: 'serving' }
    expect(await app.refusal(diaryEntries.add, { body })).toBe('invalid_amount')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes an amount of exactly 100000 and a note of 500 letters', async ({ log }) => {
    const entry = await log({ amount: 100_000, unit: 'g', note: 'x'.repeat(500) })
    expect(entry.nutrients.energy).toBeCloseTo(350_000)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('remove', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('forgets a removed entry, and says so when it is removed twice', async ({ app, date, log, namesOn }) => {
    const { id } = await log({})
    await app.ask(diaryEntries.remove, { params: { id } })

    expect(await namesOn(date)).toEqual([])
    expect(await app.refusal(diaryEntries.remove, { params: { id } })).toBe('not_found')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('change, remove and duplicate', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['00000000-0000-4000-8000-000000000000', 'not-an-id'])(
    'finds nothing under the id %s',
    async (id, { app }) => {
      expect(await app.refusal(diaryEntries.change, { params: { id }, body: { amount: 1 } })).toBe('not_found')
      expect(await app.refusal(diaryEntries.remove, { params: { id } })).toBe('not_found')
      expect(await app.refusal(diaryEntries.duplicate, { params: { id }, body: {} })).toBe('not_found')
    },
  )
})
