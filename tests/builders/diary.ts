import type { DayEntry, DiaryDay } from '@/contracts/diary'
import type { Entry } from '@/contracts/diaryEntries'
import type { Intake } from '@/contracts/intakes'

const ID = '00000000-0000-4000-8000-000000000001'
const AT = '2026-03-02T12:00:00.000Z'
const NOTHING: DiaryDay['totals']['food'] = { totals: {}, flags: {}, missing: {}, count: 0 }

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
  savedMealId: null,
  createdAt: AT,
  updatedAt: AT,
  ...over,
})

export const dayEntryOf = (over: Partial<DayEntry> = {}): DayEntry => ({
  ...entryOf(),
  imageUrl: null,
  imageLicense: null,
  icon: 'dish',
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

export const intakeOf = (over: Partial<Intake> = {}): Intake => ({
  id: ID,
  supplementId: null,
  date: '2026-03-02',
  takenAt: AT,
  scheduledTime: null,
  servings: 1,
  countsTowardTotals: true,
  nutrients: {},
  nutrientFlags: {},
  snapshot: {
    supplementId: ID,
    brand: null,
    name: 'Zinc',
    category: 'mineral',
    servingQuantity: 1,
    servingUnit: 'tablet',
    servingWeightG: null,
    barcode: null,
    source: 'user',
    license: '',
    ingredients: [],
  },
  notes: null,
  createdAt: AT,
  ...over,
})

export const dayOf = (over: Partial<DiaryDay> = {}): DiaryDay => ({
  date: '2026-03-02',
  meals: [],
  drinks: { entries: [], ml: 0, mealMl: 0, subtotal: NOTHING },
  supplementIntakes: [],
  totals: { food: NOTHING, supplements: NOTHING, combined: NOTHING },
  possibleDoubleCount: [],
  day: { status: null, tags: [], note: null },
  ...over,
})
