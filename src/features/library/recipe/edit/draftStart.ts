import { LETTERS } from '@/config/letters'
import type { Recipe } from '@/contracts/recipes'
import type { T } from '@/i18n'
import type { FoodSnapshot } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import { foodIcon } from '@/rules/foods/foodIcon'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import type { Draft, DraftFood } from './recipeDraft'

interface StoredFood {
  foodId: string | null
  recipeId: string | null
  brand: string | null
  icon: FoodIcon
  imageUrl: string | null
  basis: NutritionBasis
  kept?: FoodSnapshot
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftFood({ foodId, recipeId, brand, kept, ...shown }: StoredFood): DraftFood {
  if (recipeId) return { ...shown, id: recipeId, isRecipe: true, brand: null }
  return { ...shown, id: foodId, isRecipe: false, brand, kept }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf({ name, icon, servings, cookedWeightG, split, notes, ingredients }: Recipe): Draft {
  return {
    name,
    icon,
    servings,
    cookedWeightG,
    split,
    notes: notes ?? '',
    lines: ingredients.map(({ foodId, recipeId, amount, unit, snapshot }) => ({
      key: crypto.randomUUID(),
      food: draftFood({
        ...{ foodId, recipeId, brand: snapshot.brand ?? null, basis: snapshot, kept: snapshot },
        ...{ icon: snapshot.icon ?? foodIcon(snapshot.name), imageUrl: snapshot.imageUrl ?? null },
      }),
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
