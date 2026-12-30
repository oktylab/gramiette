import type { Entry } from '@/contracts/diaryEntries'

const ID = '00000000-0000-4000-8000-000000000001'

const AT = '2026-03-02T12:00:00.000Z'

export const entryOf = (over: Partial<Entry> = {}): Entry => ({
  id: ID,
  date: '2026-03-02',
  mealSlot: 'breakfast',
  position: 0,
  foodId: null,
  recipeId: null,
  sourceKind: 'search',
  name: 'Food',
  brand: null,
  amount: 100,
  unit: 'g',
  equivalentQuantity: null,
  equivalentUnit: null,
  nutrients: {},
  nutrientFlags: {},
  snapshot: snapshotOf(),
  estimated: false,
  note: null,
  partOf: null,
  createdAt: AT,
  updatedAt: AT,
  ...over,
})

export const snapshotOf = (over: Partial<Entry['snapshot']> = {}): Entry['snapshot'] => ({
  foodId: null,
  source: 'user',
  sourceId: null,
  name: 'Food',
  brand: null,
  basisUnit: 'g',
  nutrients: {},
  flags: {},
  density: null,
  servings: [],
  defaultServingId: null,
  packageQuantity: null,
  license: null,
  attribution: null,
  capturedFrom: null,
  ...over,
})
