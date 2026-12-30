import { describe, expect, it as base } from 'vitest'
import type { Item } from '@/components/food/item/item'
import { itemFacts, type ItemFacts } from '@/components/food/item/itemFacts'
import { translator } from '@/i18n'
import { listedFood } from '../../../plugins/builders/listedFoods'
import { ingredient, listedRecipe } from '../../../plugins/builders/recipes'

const it = base.extend(
  'factsOf',
  () =>
    (item: Item): ItemFacts =>
      itemFacts(item, { t: translator('en'), num: String, locale: 'en', imperial: false }),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('itemFacts, how a row reads', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows when the calories of a recipe are only a least', ({ factsOf }) => {
    const nutrition = {
      ...listedRecipe().nutrition,
      perServing: { energy: 300 },
      flags: { energy: 'partial' as const },
    }
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe({ nutrition }) })).toMatchObject({ kcal: 300, isLeast: true })
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe() }).isLeast).toBe(false)
    expect(factsOf({ kind: 'food', food: listedFood() }).isLeast).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says the foods of a recipe that is logged food by food, else the portion', ({ factsOf }) => {
    const ingredients = [ingredient('Oats', 380, 60), ingredient('Milk', 47, 200)]
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe({ ingredients }) }).sub).toBe('1 portion')
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe({ ingredients, split: true }) }).sub).toBe('2 foods')
  })
})
