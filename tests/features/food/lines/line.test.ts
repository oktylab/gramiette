import { describe, expect, it as base } from 'vitest'
import { OwnPortions } from '@/components/food/item/OwnPortions'
import { isReady, type Line, lineNumbers, linesSum } from '@/features/food/lines/line'
import { foodRef } from '@/features/food/lines/lineCall'
import { linesFromRecipe } from '@/features/food/lines/lineFrom'
import { linesEnergy } from '@/features/food/lines/linesText'
import { formatOf } from '../../../plugins/builders/formats'
import { ingredient, listedRecipe } from '../../../plugins/builders/recipes'
import { sheetFood } from '../../../plugins/builders/sheetFoods'

/** `line(over)`: 50 g of oats; `silent`: a line whose food does not state its calories; `bowl`: an own portion of oats */
const it = base
  .extend('line', () => (over: Partial<Line> = {}): Line => {
    const amount = { amount: 50, unit: 'g' }
    return { key: '1', name: 'Oats', food: sheetFood(), amount, isGuess: false, foundBy: 'search', ...over }
  })
  .extend('silent', ({ line }) =>
    line({ key: '2', food: sheetFood({ basis: { basisUnit: 'g', nutrients: { protein: 5 } } }) }),
  )
  .extend('bowl', { id: 'u-1', foodId: 'f1', label: 'big spoon', quantity: 45, unit: 'g' as const })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('lines, the foods of a recipe before they are logged', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts each for its amount', ({ line }) => {
    expect(lineNumbers(line())?.nutrients.energy).toBe(190)
    expect(linesSum([line(), line({ amount: { amount: 100, unit: 'g' } })]).totals.energy).toBe(570)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out what has no food, no amount, or a unit the food does not have', ({ line }) => {
    expect(isReady(line())).toBe(true)
    expect(isReady(line({ food: null }))).toBe(false)
    expect(isReady(line({ amount: { amount: null, unit: 'g' } }))).toBe(false)
    expect(isReady(line({ amount: { amount: 1, unit: 'serving:gone' } }))).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names a food by its id, and by its own copy when it was deleted', () => {
    const oats = sheetFood()
    expect(foodRef(oats)).toEqual({ foodId: 'f1' })
    expect(foodRef({ ...oats, recipeId: 'r1' })).toEqual({ recipeId: 'r1' })
    expect(foodRef({ ...oats, foodId: null })).toMatchObject({ snapshot: { name: 'Oats', basisUnit: 'g' } })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes one portion of a recipe apart with its amounts', () => {
    const recipe = listedRecipe({ servings: 2, ingredients: [ingredient('Oats', 380, 120)] })
    expect(linesFromRecipe(recipe).at(0)).toMatchObject({ amount: { amount: 60, unit: 'g' }, isGuess: false })
    expect(linesSum(linesFromRecipe(recipe)).totals.energy).toBe(228)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts a recipe that goes in food by food as its portion', ({ line }) => {
    const nutrition = { ...listedRecipe().nutrition, total: { energy: 854 }, perServing: { energy: 427 } }
    const split = listedRecipe({ split: true, nutrition })
    expect(linesSum([line({ food: null, split }), line()]).totals.energy).toBe(617)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('isReady, a food with the values of the finished drink', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no numbers until the person said what they weigh', ({ line }) => {
    expect(isReady(line({ prepared: 'asks' }))).toBe(false)
    expect(isReady(line({ prepared: 'taken' }))).toBe(true)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('linesEnergy, what they have together as text', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the least it can be with a food that does not state its calories, alone or in a recipe', ({
    line,
    silent,
  }) => {
    const fmt = formatOf()
    expect(linesEnergy([line()], fmt)).toEqual({ text: '190 kcal', isLeast: false })
    expect(linesEnergy([line({ isGuess: true })], fmt)).toEqual({ text: '~190 kcal', isLeast: false })
    expect(linesEnergy([line(), silent], fmt)).toEqual({ text: '190 kcal', isLeast: true })
    const flags = { energy: 'partial' as const }
    const nutrition = { ...listedRecipe().nutrition, perServing: { energy: 427 }, flags }
    const saved = line({ food: null, split: listedRecipe({ split: true, nutrition }) })
    expect(linesEnergy([saved], fmt)).toEqual({ text: '427 kcal', isLeast: true })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is unknown, not zero, when none of them says', ({ silent }) => {
    const fmt = formatOf()
    expect(linesEnergy([silent], fmt).text).toBe('? kcal')
    expect(linesEnergy([], fmt).text).toBe('0 kcal')
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('OwnPortions', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('join only their food, and are counted', ({ line, bowl }) => {
    const oats = sheetFood()
    const own = new OwnPortions([bowl])
    expect(own.join('f2', oats.basis)).toBe(oats.basis)
    const food = { ...oats, basis: own.join('f1', oats.basis) }
    expect(lineNumbers(line({ food, amount: { amount: 2, unit: 'serving:u-1' } }))?.nutrients.energy).toBe(342)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are not used again after they were deleted', ({ bowl }) => {
    const last = { amount: 2, unit: 'serving:u-1' }
    expect(new OwnPortions([bowl]).still(last)).toEqual(last)
    expect(new OwnPortions([]).still(last)).toBeNull()
    expect(new OwnPortions(undefined).still(last)).toEqual(last)
  })
})
