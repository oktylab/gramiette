import type { ListedRecipe } from '@/contracts/recipes'
import type { ListedMeal } from '@/contracts/savedMeals'

type Ingredient = ListedRecipe['ingredients'][number]
type MealFood = ListedMeal['items'][number]
type Snapshot = Ingredient['snapshot']

const CREATED = '2026-03-01T08:00:00.000Z'

// Per 100 g, with its energy alone.
export function snapshotOf(name: string, energy: number): Snapshot {
  return {
    foodId: null,
    source: 'usda',
    sourceId: null,
    name,
    brand: null,
    basisUnit: 'g',
    nutrients: { energy },
    flags: {},
    density: null,
    servings: [],
    defaultServingId: null,
    packageQuantity: null,
    license: null,
    attribution: null,
    capturedFrom: null,
  }
}

// So many grams of a food that says only its energy.
export function ingredient(name: string, energy: number, grams: number, over: Partial<Ingredient> = {}): Ingredient {
  const food = { id: name, foodId: name, ingredientRecipeId: null, name, brand: null }
  return { ...food, amount: grams, unit: 'g', snapshot: snapshotOf(name, energy), ...over }
}

export function mealFood(name: string, energy: number, grams: number, over: Partial<MealFood> = {}): MealFood {
  return { foodId: name, recipeId: null, name, amount: grams, unit: 'g', snapshot: snapshotOf(name, energy), ...over }
}

export function listedRecipe(over: Partial<ListedRecipe> = {}): ListedRecipe {
  return {
    id: 'recipe',
    userId: 'person',
    name: 'Recipe',
    servings: 4,
    cookedWeightG: null,
    notes: null,
    createdAt: CREATED,
    updatedAt: CREATED,
    ingredients: [],
    nutrition: { total: {}, perServing: {}, flags: {}, missing: {}, rawWeightG: null, weightG: null },
    last: null,
    ...over,
  }
}

export function listedMeal(over: Partial<ListedMeal> = {}): ListedMeal {
  return {
    id: 'meal',
    userId: 'person',
    name: 'Meal',
    items: [],
    createdAt: CREATED,
    last: null,
    totals: { totals: {}, flags: {}, missing: {}, count: 0 },
    ...over,
  }
}
