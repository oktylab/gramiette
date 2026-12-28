import type { Recipe } from '@/contracts/recipes'
import type { ListedMeal } from '@/contracts/savedMeals'
import type { T } from '@/i18n'
import type { FoodSnapshot } from '@/domain/food'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { type Draft, type DraftFood, EMPTY_DRAFT } from './recipeDraft'

const NAME_LETTERS = 120

interface StoredFood {
  foodId: string | null
  recipeId: string | null
  brand: string | null
  basis: NutritionBasis
  kept?: FoodSnapshot
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftFood({ foodId, recipeId, brand, basis, kept }: StoredFood): DraftFood | null {
  if (recipeId) return { id: recipeId, isRecipe: true, brand: null, basis }
  return foodId ? { id: foodId, isRecipe: false, brand, basis, kept } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf({ name, servings, cookedWeightG, notes, ingredients }: Recipe): Draft {
  return {
    name,
    servings,
    cookedWeightG,
    notes: notes ?? '',
    lines: ingredients.map(({ id, foodId, ingredientRecipeId: recipeId, brand, snapshot, ...line }) => ({
      key: id,
      food: draftFood({ foodId, recipeId, brand, basis: snapshot, kept: snapshot }),
      name: line.name,
      amount: line.amount,
      unit: line.unit,
    })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOfCopy(recipe: Recipe, t: T): Draft {
  const draft = draftOf(recipe)
  const room = NAME_LETTERS - t('library.copyName', { name: '' }).length
  // never half of an emoji
  const name = recipe.name.slice(0, room).replace(/[\uD800-\uDBFF]$/, '')
  return {
    ...draft,
    name: t('library.copyName', { name }),
    lines: draft.lines.map((line) => ({ ...line, key: crypto.randomUUID() })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOfMeal({ name, items }: Pick<ListedMeal, 'name' | 'items'>): Draft {
  return {
    ...EMPTY_DRAFT,
    name,
    servings: 1,
    lines: items.map(({ foodId, recipeId, snapshot, ...line }) => ({
      key: crypto.randomUUID(),
      food: draftFood({ foodId, recipeId, brand: snapshot.brand, basis: snapshot, kept: snapshot }),
      name: line.name,
      amount: line.amount,
      unit: line.unit,
    })),
  }
}
