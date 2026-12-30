import type { ListedRecipe, recipes } from '@/contracts/recipes'
import type { Sent } from '@/core/endpoint'

type Ingredient = ListedRecipe['ingredients'][number]
type Snapshot = Ingredient['snapshot']
/** a line of a recipe, as the screens send it */
export type SentIngredient = Sent<typeof recipes.save>['body']['ingredients'][number]

const CREATED = '2026-03-01T08:00:00.000Z'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Per 100 g, with its energy alone.
export function energySnapshot(name: string, energy: number): Snapshot {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// So many grams of a food that says only its energy.
export function ingredient(name: string, energy: number, grams: number, over: Partial<Ingredient> = {}): Ingredient {
  return { foodId: name, recipeId: null, amount: grams, unit: 'g', snapshot: energySnapshot(name, energy), ...over }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function listedRecipe(over: Partial<ListedRecipe> = {}): ListedRecipe {
  return {
    id: 'recipe',
    name: 'Recipe',
    icon: null,
    servings: 4,
    cookedWeightG: null,
    split: false,
    notes: null,
    createdAt: CREATED,
    updatedAt: CREATED,
    ingredients: [],
    nutrition: { total: {}, perServing: {}, flags: {}, missing: {}, rawWeightG: null, weightG: null },
    last: null,
    ...over,
  }
}

export const grams = (foodId: string, amount: number): SentIngredient => ({ foodId, amount, unit: 'g' })

// So much of another recipe.
export const part = (recipeId: string, amount: number, unit = 'g'): SentIngredient => ({ recipeId, amount, unit })
