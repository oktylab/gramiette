import { describe, expect, it } from 'vitest'
import { type ItemFacts, itemFacts, type Item } from '@/components/food'
import { translator } from '@/i18n'
import { listedFood } from '../../builders/listedFoods'
import { ingredient, listedRecipe } from '../../builders/recipes'

const reader = { t: translator('en'), num: String, locale: 'en', imperial: false }
const factsOf = (item: Item): ItemFacts => itemFacts(item, reader)

describe('how a row reads', () => {
  it('knows when the calories of a recipe are only a least', () => {
    const nutrition = {
      ...listedRecipe().nutrition,
      perServing: { energy: 300 },
      flags: { energy: 'partial' as const },
    }
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe({ nutrition }) })).toMatchObject({ kcal: 300, isLeast: true })
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe() }).isLeast).toBe(false)
    expect(factsOf({ kind: 'food', food: listedFood() }).isLeast).toBe(false)
  })

  it('says the foods of a recipe that is logged food by food, else the portion', () => {
    const ingredients = [ingredient('Oats', 380, 60), ingredient('Milk', 47, 200)]
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe({ ingredients }) }).sub).toBe('1 portion')
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe({ ingredients, split: true }) }).sub).toBe('2 foods')
  })
})
