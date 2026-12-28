import { describe, expect, it } from 'vitest'
import type { Recipe } from '@/contracts/recipes'
import { draftOf, draftOfCopy, draftOfMeal } from '@/features/library/recipe/draftStart'
import { lineOfFood } from '@/features/library/recipe/lineOfFood'
import { draftInput, EMPTY_DRAFT, isOpen, sumsOf } from '@/features/library/recipe/recipeDraft'
import { translator } from '@/i18n'
import { ingredient, listedMeal, listedRecipe, mealFood } from '../../../builders/recipes'
import { sheetFood } from '../../../builders/sheetFoods'

const t = translator('en')
const BEEF = ingredient('beef', 200, 300)
const TOMATO = ingredient('tomato', 20, 200)

function ragu(over: Partial<Recipe> = {}): Recipe {
  return listedRecipe({ name: 'Sunday ragu', servings: 4, ingredients: [BEEF, TOMATO], ...over })
}

describe('a recipe being written', () => {
  it('adds up to a portion as the engine will', () => {
    expect(sumsOf(draftOf(ragu()))?.perServing.energy).toBeCloseTo(160)
  })

  it('says nothing about a portion without portions or foods', () => {
    expect(sumsOf(EMPTY_DRAFT)).toBeNull()
    expect(sumsOf({ ...draftOf(ragu()), servings: null })).toBeNull()
  })

  it('says nothing about a portion when a food cannot be measured in the unit of its line', () => {
    expect(sumsOf(draftOf(ragu({ ingredients: [BEEF, { ...TOMATO, unit: 'serving:gone' }] })))).toBeNull()
  })

  it('asks about a line whose food is gone or that has no amount, and does not send it', () => {
    const gone = ingredient('gone', 20, 200, { foodId: null })
    const draft = draftOf(ragu({ ingredients: [BEEF, gone] }))
    expect(draft.lines.map(isOpen)).toEqual([false, true])
    expect(draft.lines.map((line) => isOpen({ ...line, amount: null }))).toEqual([true, true])
    expect(draftInput({ ...draft, name: ' Ragu ', notes: ' ', cookedWeightG: 0 })).toEqual({
      name: 'Ragu',
      servings: 4,
      cookedWeightG: null,
      notes: null,
      ingredients: [{ foodId: 'beef', kept: BEEF.snapshot, amount: 300, unit: 'g' }],
    })
  })

  it('sends no copy for a food that was chosen anew, in place of a line or not', () => {
    const draft = draftOf(ragu())
    const food = sheetFood({ foodId: 'beef' })
    const lines = draft.lines.map((instead) => lineOfFood(food, { imperial: false, instead }, t))
    expect(draftInput({ ...draft, lines })?.ingredients).toEqual([
      { foodId: 'beef', amount: 300, unit: 'g' },
      { foodId: 'beef', amount: 200, unit: 'g' },
    ])
  })

  it('leaves out a food with the values of the finished drink until the person said what they weigh', () => {
    const cocoa = sheetFood({ foodId: 'cocoa', qualityFlags: ['prepared'] })
    const line = lineOfFood(cocoa, { imperial: false }, t)
    const draft = { ...draftOf(ragu()), lines: [...draftOf(ragu()).lines, line] }
    expect(line.food?.prepared).toBe('asks')
    expect(isOpen(line)).toBe(true)
    expect(draftInput(draft)?.ingredients).toHaveLength(2)
    const taken = { ...line, food: line.food && { ...line.food, prepared: 'taken' as const } }
    expect(isOpen(taken)).toBe(false)
    expect(draftInput({ ...draft, lines: [taken] })?.ingredients).toMatchObject([{ foodId: 'cocoa' }])
    expect(lineOfFood(sheetFood(), { imperial: false }, t).food?.prepared).toBeUndefined()
  })

  it('cannot be saved without a name, portions or one decided ingredient', () => {
    const draft = draftOf(ragu())
    expect(draftInput(draft)).not.toBeNull()
    expect(draftInput({ ...draft, name: ' ' })).toBeNull()
    expect(draftInput({ ...draft, servings: null })).toBeNull()
    expect(draftInput({ ...draft, lines: draft.lines.map((line) => ({ ...line, food: null })) })).toBeNull()
  })
})

describe('where a new recipe starts from', () => {
  it('a copy has a name of its own and lines of its own, and the name stays inside the limit', () => {
    const recipe = ragu()
    const copy = draftOfCopy(recipe, t)
    expect(copy.name).not.toBe(recipe.name)
    expect(copy.name).toContain('Sunday ragu')
    expect(copy.lines.map(({ key }) => key)).not.toEqual(draftOf(recipe).lines.map(({ key }) => key))
    expect(draftInput(copy)?.ingredients).toEqual(draftInput(draftOf(recipe))?.ingredients)
    const long = draftOfCopy(ragu({ name: '🍝'.repeat(60) }), t).name
    expect(long.length).toBeLessThanOrEqual(120)
    expect(long).toBe(long.toWellFormed())
  })

  it('a saved meal becomes one portion, with a recipe in it still a recipe', () => {
    const items = [mealFood('oats', 380, 60), mealFood('Ragu', 160, 1, { foodId: null, recipeId: 'r1' })]
    expect(draftInput(draftOfMeal(listedMeal({ name: 'Usual breakfast', items })))).toMatchObject({
      name: 'Usual breakfast',
      servings: 1,
      ingredients: [{ foodId: 'oats' }, { ingredientRecipeId: 'r1' }],
    })
  })
})
