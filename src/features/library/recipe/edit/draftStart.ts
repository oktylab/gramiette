import { LETTERS } from '@/config/letters'
import type { Recipe } from '@/contracts/recipes'
import type { T } from '@/i18n'
import type { FoodSnapshot } from '@/domain/food'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import type { Draft, DraftFood } from './recipeDraft'

interface StoredFood {
  foodId: string | null
  recipeId: string | null
  brand: string | null
  basis: NutritionBasis
  kept?: FoodSnapshot
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftFood({ foodId, recipeId, brand, basis, kept }: StoredFood): DraftFood {
  if (recipeId) return { id: recipeId, isRecipe: true, brand: null, basis }
  return { id: foodId, isRecipe: false, brand, basis, kept }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf({ name, servings, cookedWeightG, split, notes, ingredients }: Recipe): Draft {
  return {
    name,
    servings,
    cookedWeightG,
    split,
    notes: notes ?? '',
    lines: ingredients.map(({ foodId, recipeId, amount, unit, snapshot }) => ({
      key: crypto.randomUUID(),
      food: draftFood({ foodId, recipeId, brand: snapshot.brand ?? null, basis: snapshot, kept: snapshot }),
      name: snapshot.name,
      amount,
      unit,
    })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOfCopy(recipe: Recipe, t: T): Draft {
  const draft = draftOf(recipe)
  const room = LETTERS.recipeName - t('library.copyName', { name: '' }).length
  // never half of an emoji
  const name = recipe.name.slice(0, room).replace(/[\uD800-\uDBFF]$/, '')
  return { ...draft, name: t('library.copyName', { name }) }
}
