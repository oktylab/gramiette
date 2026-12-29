import type { ListedRecipe } from '@/contracts/recipes'

type Ingredient = ListedRecipe['ingredients'][number]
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
  return { foodId: name, recipeId: null, amount: grams, unit: 'g', snapshot: snapshotOf(name, energy), ...over }
}

export function listedRecipe(over: Partial<ListedRecipe> = {}): ListedRecipe {
  return {
    id: 'recipe',
    name: 'Recipe',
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
