import type { NormalizedFood } from '@/domain/food'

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

export const plain = (
  sourceId: string,
  name: string,
  energy: number,
  more: Partial<NormalizedFood> = {},
): NormalizedFood => record({ sourceId, name, nutrients: { energy }, ...more })

export const EGG = plain('e', 'Egg', 70, {
  basisUnit: 'serving',
  servings: [{ id: 'one', label: 'egg', quantity: 1, unit: 'serving' }],
  defaultServingId: 'one',
})
