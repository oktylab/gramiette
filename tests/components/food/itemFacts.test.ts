import { describe, expect, it } from 'vitest'
import { type ItemFacts, itemFacts, type Item } from '@/components/food'
import { translator } from '@/i18n'
import { listedFood } from '../../builders/listedFoods'
import { listedMeal, listedRecipe } from '../../builders/recipes'

const reader = { t: translator('en'), num: String, locale: 'en', imperial: false }
const factsOf = (item: Item): ItemFacts => itemFacts(item, reader)

describe('how a row reads', () => {
  it('knows when the calories of a recipe or a saved meal are only a least', () => {
    const nutrition = {
      ...listedRecipe().nutrition,
      perServing: { energy: 300 },
      flags: { energy: 'partial' as const },
    }
    expect(factsOf({ kind: 'recipe', recipe: listedRecipe({ nutrition }) })).toMatchObject({ kcal: 300, isLeast: true })
    const totals = { totals: { energy: 427 }, flags: { energy: 'partial' as const }, missing: { energy: 1 }, count: 2 }
    expect(factsOf({ kind: 'meal', meal: listedMeal({ totals }) })).toMatchObject({ kcal: 427, isLeast: true })
    expect(factsOf({ kind: 'meal', meal: listedMeal() }).isLeast).toBe(false)
    expect(factsOf({ kind: 'food', food: listedFood() }).isLeast).toBe(false)
  })
})
