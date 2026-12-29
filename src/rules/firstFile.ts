import type { Row } from '@/domain/dataFile'

interface FirstRows {
  bodyWeights: Row[]
  bodyMeasurements: Row[]
  recipes: Row[]
  recipeIngredients: Row[]
  savedMeals: Row[]
  diaryEntries: Row[]
  recentSearches: Row[]
}

interface RowsOfToday {
  bodyReadings: Row[]
  recipes: Row[]
  diaryEntries: Row[]
  recentSearches: unknown[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The rows of a file of version 1, which had a table for each part of a recipe, for saved meals, for the weight and for
// the searches.
export function fromFirstFile(first: FirstRows): RowsOfToday {
  const linesOf = Map.groupBy(first.recipeIngredients, ({ recipeId }) => recipeId)
  const recipes = first.recipes.map((recipe) => ({
    ...recipe,
    ingredients: byPosition(linesOf.get(recipe.id) ?? []).map(({ ingredientRecipeId: recipeId, ...line }) => ({
      ...line,
      recipeId,
    })),
  }))
  return {
    bodyReadings: [
      ...first.bodyWeights.map(({ weightKg: value, ...weight }) => ({ ...weight, kind: 'weight', value })),
      ...first.bodyMeasurements,
    ],
    recipes: [...recipes, ...first.savedMeals.map(recipeOfMeal)],
    diaryEntries: first.diaryEntries.map(({ savedMealId: partOf, ...entry }) => ({ ...entry, partOf })),
    recentSearches: newestFirst(first.recentSearches).map(({ query }) => query),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function recipeOfMeal({ items, ...meal }: Row): Row {
  return { ...meal, servings: 1, split: true, updatedAt: meal.createdAt, ingredients: items }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function byPosition(lines: Row[]): Row[] {
  return [...lines].sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function newestFirst(searches: Row[]): Row[] {
  return [...searches].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}
