import type { Entry } from '@/shared/schemas/diary/diaryEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const entryOf = (over: Partial<Entry> = {}): Entry => ({
  id: '00000000-0000-4000-8000-000000000001',
  date: '2026-03-02',
  mealSlot: 'breakfast',
  position: 0,
  foodId: null,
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
  createdAt: '2026-03-02T12:00:00.000Z',
  updatedAt: '2026-03-02T12:00:00.000Z',
  ...over,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
