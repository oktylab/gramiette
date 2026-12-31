import { describe, expect, it as base } from 'vitest'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { foodItemFacts, type FoodItemFacts } from '@/frontend/utils/foods/foodItemFacts'
import { translator } from '@/shared/i18n/language/translator'
import { snapshotOf } from '../../../plugins/builders/diary'
import { listedFood } from '../../../plugins/builders/listedFoods'
import { ingredient, recipeOf } from '../../../plugins/builders/recipes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'factsOf',
  () =>
    (item: FoodItem): FoodItemFacts =>
      foodItemFacts(item, { t: translator('en'), num: String, locale: 'en', imperial: false }),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('itemFacts, how a row reads', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows when the calories of a recipe are only a least', ({ factsOf }) => {
    const oats = ingredient('Oats', 400, 300)
    const silent = { ...ingredient('Broth', 0, 100), snapshot: snapshotOf({ nutrients: {} }) }
    expect(factsOf(recipeOf({ ingredients: [oats, silent] }))).toMatchObject({ kcal: 300, isLeast: true })
    expect(factsOf(recipeOf({ ingredients: [oats] })).isLeast).toBe(false)
    expect(factsOf(listedFood()).isLeast).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a portion of a recipe for sure, and an amount never logged for a guess', ({ factsOf }) => {
    const portion = { amount: 1, unit: 'serving:portion' }
    expect(factsOf(recipeOf({ ingredients: [ingredient('Oats', 400, 300)] }))).toMatchObject({
      isGuess: false,
      portion,
    })
    expect(factsOf(listedFood()).isGuess).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says the foods of a recipe that is logged food by food, else the portion', ({ factsOf }) => {
    const ingredients = [ingredient('Oats', 380, 60), ingredient('Milk', 47, 200)]
    expect(factsOf(recipeOf({ ingredients })).sub).toBe('1 portion')
    expect(factsOf(recipeOf({ ingredients, split: true })).sub).toBe('2 foods')
  })
})
