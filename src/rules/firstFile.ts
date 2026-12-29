import type { Row } from '@/domain/dataFile'

interface FirstRows {
  bodyWeights: Row[]
  bodyMeasurements: Row[]
  recipes: Row[]
  recipeIngredients: Row[]
  savedMeals: Row[]
  diaryEntries: Row[]
  recentSearches: Row[]
  nutritionTargets: Row[]
  checkIns: Row[]
  favouriteFoods: Row[]
  userServings: Row[]
}

interface RowsOfToday {
  bodyReadings: Row[]
  recipes: Row[]
  diaryEntries: Row[]
  recentSearches: unknown[]
  planDays: Row[]
  keptFoods: Row[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The rows of a file of version 1, which had a table for each part of a recipe, for saved meals, for the weight, for the
// searches, for check-ins and for favourites.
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
    planDays: planDays(first),
    keptFoods: keptFoods(first),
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function planDays({ nutritionTargets, checkIns }: FirstRows): Row[] {
  const targetOn = new Map(nutritionTargets.map(({ effectiveFrom, ...target }) => [effectiveFrom, target]))
  const checkInOn = new Map(checkIns.map(({ id, date, createdAt, ...checkIn }) => [date, { id, createdAt, checkIn }]))
  const dates = [...new Set([...targetOn.keys(), ...checkInOn.keys()])]
  return dates.map((date) => ({ date, ...checkInOn.get(date), ...targetOn.get(date) }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function keptFoods({ favouriteFoods, userServings }: FirstRows): Row[] {
  const starOf = new Map(favouriteFoods.map(({ foodId, createdAt }) => [foodId, createdAt]))
  const servingsOf = Map.groupBy(userServings, ({ foodId }) => foodId)
  const foods = [...new Set([...starOf.keys(), ...servingsOf.keys()])]
  return foods.map((foodId) => ({
    foodId,
    starredAt: starOf.get(foodId) ?? null,
    servings: (servingsOf.get(foodId) ?? []).map(({ id, label, quantity, unit }) => ({ id, label, quantity, unit })),
  }))
}
