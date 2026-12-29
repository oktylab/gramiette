import type { LoggedFood } from '@/contracts/foods'

const DAY = '2026-03-01T08:00:00.000Z'

export function listedFood(over: Partial<LoggedFood> = {}): LoggedFood {
  return {
    id: 'food',
    source: 'usda',
    sourceId: '1',
    name: 'Food',
    brand: null,
    category: null,
    icon: 'dish',
    barcode: null,
    countries: [],
    basisUnit: 'g',
    nutrients: { energy: 100 },
    nutrientFlags: {},
    density: null,
    servings: [],
    defaultServingId: null,
    packageQuantity: null,
    packageUnit: null,
    ingredientsText: null,
    imageUrl: null,
    imageLicense: null,
    license: 'CC0',
    attribution: 'USDA',
    sourceUrl: null,
    language: null,
    completeness: 1,
    names: {},
    scores: {},
    qualityFlags: [],
    createdBy: null,
    archivedAt: null,
    importedAt: DAY,
    sourceUpdatedAt: null,
    createdAt: DAY,
    updatedAt: DAY,
    last: null,
    ...over,
  }
}
