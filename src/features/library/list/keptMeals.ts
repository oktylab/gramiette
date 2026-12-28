import type { ListedRecipe } from '@/contracts/recipes'
import type { ListedMeal } from '@/contracts/savedMeals'
import { matches } from '@/domain/matches'

export const SHOWS = ['all', 'recipes', 'groups'] as const
export const ORDERS = ['new', 'name'] as const

export type KeptMeal = { kind: 'recipe'; recipe: ListedRecipe } | { kind: 'meal'; meal: ListedMeal }

interface Lists {
  recipes: ListedRecipe[]
  meals: ListedMeal[]
}

interface Wanted {
  show: (typeof SHOWS)[number]
  order: (typeof ORDERS)[number]
  query: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function keptMeals({ recipes, meals }: Lists, { show, order, query }: Wanted): KeptMeal[] {
  const all: KeptMeal[] = [
    ...(show === 'groups' ? [] : recipes.map((recipe): KeptMeal => ({ kind: 'recipe', recipe }))),
    ...(show === 'recipes' ? [] : meals.map((meal): KeptMeal => ({ kind: 'meal', meal }))),
  ]
  return all
    .filter((kept) => matches(keptThing(kept).name, query))
    .sort((a, b) =>
      order === 'name' ? keptThing(a).name.localeCompare(keptThing(b).name) : changedAt(b).localeCompare(changedAt(a)),
    )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function keptThing(kept: KeptMeal): ListedRecipe | ListedMeal {
  return kept.kind === 'recipe' ? kept.recipe : kept.meal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A saved meal is never changed.
function changedAt(kept: KeptMeal): string {
  return kept.kind === 'recipe' ? kept.recipe.updatedAt : kept.meal.createdAt
}
