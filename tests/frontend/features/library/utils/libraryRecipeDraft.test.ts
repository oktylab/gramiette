import { describe, expect, it as base } from 'vitest'
import type { Recipe } from '@/shared/schemas/foods/food'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import {
  draftInput,
  draftOfCopy,
  isOpen,
  lineOfFood,
  missingOf,
  newRecipeDraft,
  recipeDraftOf,
  sumsOf,
} from '@/frontend/features/library/utils/libraryRecipeDraft'
import { translator } from '@/shared/i18n/language/translator'
import { ingredient, recipeOf } from '../../../../plugins/builders/recipes'
import { sheetFood } from '../../../../plugins/builders/sheetFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('beef', ingredient('beef', 200, 300))
  .extend('tomato', ingredient('tomato', 20, 200))
  .extend(
    'ragu',
    ({ beef, tomato }) =>
      (recipe: Partial<Recipe> = {}, name = 'Sunday ragu'): RecipeFood =>
        recipeOf({ servings: 4, ingredients: [beef, tomato], ...recipe }, { name }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('recipeDraft, a recipe being written', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds up to a portion as the engine will', ({ ragu }) => {
    expect(sumsOf(recipeDraftOf(ragu()))?.perServing.energy).toBeCloseTo(160)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what it still needs, in the order of the page', ({ ragu }) => {
    const draft = recipeDraftOf(ragu())
    expect(missingOf(newRecipeDraft())).toBe('name')
    expect(missingOf({ ...draft, name: ' ' })).toBe('name')
    expect(missingOf({ ...draft, servings: null })).toBe('servings')
    expect(missingOf({ ...draft, lines: [] })).toBe('lines')
    expect(missingOf(draft)).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing about a portion without portions or foods', ({ ragu }) => {
    expect(sumsOf(newRecipeDraft())).toBeNull()
    expect(sumsOf({ ...recipeDraftOf(ragu()), servings: null })).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing about a portion when a food cannot be measured in the unit of its line', ({ ragu }) => {
    const draft = recipeDraftOf(ragu())
    expect(sumsOf({ ...draft, lines: draft.lines.map((line) => ({ ...line, unit: 'serving:gone' })) })).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no icon while the recipe has the usual one of its name', ({ ragu }) => {
    expect(recipeDraftOf(ragu()).icon).toBeNull()
    expect(recipeDraftOf({ ...ragu(), icon: 'apple' }).icon).toBe('apple')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks about a line without an amount, and does not send it', ({ beef, ragu }) => {
    const draft = recipeDraftOf(ragu())
    const lines = draft.lines.map((line, i) => (i === 0 ? line : { ...line, amount: null }))
    expect(lines.map(isOpen)).toEqual([false, true])
    expect(draftInput({ ...draft, lines, name: ' Ragu ', notes: ' ', cookedWeightG: 0 })).toEqual({
      name: 'Ragu',
      icon: null,
      servings: 4,
      cookedWeightG: null,
      split: false,
      notes: null,
      ingredients: [{ foodId: 'beef', kept: beef.snapshot, amount: 300, unit: 'g' }],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps a food that is gone by its copy, and a recipe in it by its id', ({ ragu }) => {
    const gone = ingredient('gone', 20, 200, { foodId: null })
    const sauce = ingredient('sauce', 60, 100, { foodId: 'r1' })
    expect(draftInput(recipeDraftOf(ragu({ split: true, ingredients: [gone, sauce] })))).toMatchObject({
      split: true,
      ingredients: [
        { foodId: null, kept: gone.snapshot, amount: 200 },
        { foodId: 'r1', amount: 100 },
      ],
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('sends no copy for a food that was chosen anew, in place of a line or not', ({ ragu }) => {
    const draft = recipeDraftOf(ragu())
    const food = sheetFood({ foodId: 'beef' })
    const lines = draft.lines.map((instead) =>
      lineOfFood(food, { key: instead.key, imperial: false, instead }, translator('en')),
    )
    expect(draftInput({ ...draft, lines })?.ingredients).toEqual([
      { foodId: 'beef', amount: 300, unit: 'g' },
      { foodId: 'beef', amount: 200, unit: 'g' },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out a food with the values of the finished drink until the person said what they weigh', ({ ragu }) => {
    const cocoa = sheetFood({ foodId: 'cocoa', qualityFlags: ['prepared'] })
    const line = lineOfFood(cocoa, { key: 'new', imperial: false }, translator('en'))
    const draft = { ...recipeDraftOf(ragu()), lines: [...recipeDraftOf(ragu()).lines, line] }
    expect(line.food.prepared).toBe('asks')
    expect(isOpen(line)).toBe(true)
    expect(draftInput(draft)?.ingredients).toHaveLength(2)
    const taken = { ...line, food: { ...line.food, prepared: 'taken' as const } }
    expect(isOpen(taken)).toBe(false)
    expect(draftInput({ ...draft, lines: [taken] })?.ingredients).toMatchObject([{ foodId: 'cocoa' }])
    expect(lineOfFood(sheetFood(), { key: 'new', imperial: false }, translator('en')).food.prepared).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cannot be saved without a name, portions or one decided ingredient', ({ ragu }) => {
    const draft = recipeDraftOf(ragu())
    expect(draftInput(draft)).not.toBeNull()
    expect(draftInput({ ...draft, name: ' ' })).toBeNull()
    expect(draftInput({ ...draft, servings: null })).toBeNull()
    expect(draftInput({ ...draft, lines: draft.lines.map((line) => ({ ...line, amount: null })) })).toBeNull()
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('draftOfCopy, where a new recipe starts from', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('a copy has a name of its own and the same foods, and the name stays inside the limit', ({
    beef,
    tomato,
    ragu,
  }) => {
    const recipe = ragu()
    const copy = draftOfCopy(recipe, translator('en'))
    expect(copy.name).not.toBe(recipe.name)
    expect(copy.name).toContain('Sunday ragu')
    expect(draftInput(copy)?.ingredients).toEqual([
      { foodId: 'beef', kept: beef.snapshot, amount: 300, unit: 'g' },
      { foodId: 'tomato', kept: tomato.snapshot, amount: 200, unit: 'g' },
    ])
    const long = draftOfCopy(ragu({}, '🍝'.repeat(60)), translator('en')).name
    expect(long.length).toBeLessThanOrEqual(120)
    expect(long).toBe(long.toWellFormed())
  })
})
