import type { NormalizedFood } from '@/domain/food'

// A record as a source delivers it: per 100 g, with nothing known but what `over` says.
export const record = (over: Partial<NormalizedFood> = {}): NormalizedFood => ({
  source: 'usda',
  sourceId: over.name ?? 'food',
  name: 'Food',
  brand: null,
  category: null,
  icon: 'dish',
  barcode: null,
  barcodeAliases: [],
  basisUnit: 'g',
  nutrients: {},
  nutrientFlags: {},
  density: null,
  servings: [],
  defaultServingId: null,
  packageQuantity: null,
  packageUnit: null,
  ingredientsText: null,
  imageUrl: null,
  imageLicense: null,
  license: 'CC0-1.0',
  attribution: 'USDA',
  sourceUrl: null,
  language: 'en',
  qualityFlags: [],
  sourceUpdatedAt: null,
  ...over,
})

// A record with its energy alone: for tests about amounts, meals and lists.
export const plain = (
  sourceId: string,
  name: string,
  energy: number,
  more: Partial<NormalizedFood> = {},
): NormalizedFood => record({ sourceId, name, nutrients: { energy }, ...more })

// An egg of 70 kcal, which is counted and never weighed.
export const EGG = plain('e', 'Egg', 70, {
  basisUnit: 'serving',
  servings: [{ id: 'one', label: 'egg', quantity: 1, unit: 'serving' }],
  defaultServingId: 'one',
})
