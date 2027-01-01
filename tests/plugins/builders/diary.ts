import type { Entry } from '@/shared/schemas/diary/diaryEntries'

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
