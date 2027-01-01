import { z } from 'zod'
import { MOST_AMOUNT, MOST_INGREDIENTS } from '@/shared/config/foods/limits'
import { endpoint } from '@/shared/core/endpoint'
import { ENTRY_SOURCES } from '@/shared/enums/entries'
import { AMOUNT_ERRORS } from '@/shared/enums/errors'
import { BASIS_UNITS, MEASURED_UNITS } from '@/shared/enums/units'
import { FoodSnapshot, PhotoAddress } from '@/shared/schemas/foods/food'
import { FOOD_ICONS } from '@/shared/enums/foodIcons'
import { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { CalendarDay, Done } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Amount = z.number().positive().max(MOST_AMOUNT)

const Unit = z.string().max(64).min(1)

const Note = z.string().max(500)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Entry = z.object({
  id: z.guid(),
  date: CalendarDay,
  mealSlot: z.string(),
  position: z.number(),

  name: z.string(),
  brand: z.string().nullable(),
  amount: z.number(),
  unit: z.string(),
  estimated: z.boolean(),
  note: z.string().nullable(),
  nutrients: NutrientMap,
  nutrientFlags: NutrientFlags,
  equivalentQuantity: z.number().nullable(),
  equivalentUnit: z.enum(MEASURED_UNITS).nullable(),

  sourceKind: z.enum(ENTRY_SOURCES),
  snapshot: FoodSnapshot,
  foodId: z.guid().nullable(),
  partOf: z.guid().nullable(),

  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type Entry = z.infer<typeof Entry>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const QuickFood = z.object({
  name: z.string().trim().max(200).min(1),
  nutrients: z.record(z.string(), z.number().min(0).max(MOST_AMOUNT)),
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish(),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const LooseServing = z.object({
  id: z.string().max(40),
  label: z.string().max(80),
  quantity: z.number().positive(),
  unit: z.enum(BASIS_UNITS),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const LooseFood = z.object({
  name: z.string().trim().max(200).min(1),
  brand: z.string().max(120).nullish(),
  basisUnit: z.enum(BASIS_UNITS),
  nutrients: z.record(z.string(), z.number().min(0)),
  servings: z.array(LooseServing).max(20).default([]),
  defaultServingId: z.string().max(40).nullish(),
  source: z.string().max(40),
  sourceId: z.string().max(80).nullish(),
  license: z.string().max(80).nullish(),
  attribution: z.string().max(300).nullish(),
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish(),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Place = z.object({ date: CalendarDay, mealSlot: z.string().max(32).min(1) })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const EntryInput = z.object({
  ...Place.shape,
  amount: Amount,
  unit: Unit,
  estimated: z.boolean().default(false),
  note: Note.nullish(),
  sourceKind: z.enum(ENTRY_SOURCES).default('search'),
  foodId: z.uuid().nullish(),
  custom: QuickFood.nullish(),
  snapshot: LooseFood.nullish(),
  kept: FoodSnapshot.nullish(),
  position: z.number().int().min(0).optional(),
})

export type EntryInput = z.infer<typeof EntryInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const EntryChangeInput = z.object({
  date: Place.shape.date.exactOptional(),
  mealSlot: Place.shape.mealSlot.exactOptional(),
  amount: Amount.exactOptional(),
  unit: Unit.exactOptional(),
  estimated: z.boolean().exactOptional(),
  note: Note.nullable().exactOptional(),
})

export type EntryChangeInput = z.infer<typeof EntryChangeInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Meal = z.string().max(32).optional()

export const CopyInput = z.object({ fromDate: CalendarDay, toDate: CalendarDay, fromMeal: Meal, toMeal: Meal })

export type CopyInput = z.infer<typeof CopyInput>

export const EntryPlaceInput = z.object({ mealSlot: z.string().max(32), place: z.number().int().min(0) })

export type EntryPlaceInput = z.infer<typeof EntryPlaceInput>

export const TwinPlaceInput = z.object({ date: CalendarDay.optional(), mealSlot: Meal })

export type TwinPlaceInput = z.infer<typeof TwinPlaceInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Unpacked = z.object({
  was: Entry,
  entries: z.array(Entry),
})

export type Unpacked = z.infer<typeof Unpacked>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const PackInput = z.object({
  entryIds: z.array(z.uuid()).min(1).max(MOST_INGREDIENTS),
  was: z.object({
    id: z.uuid(),
    date: CalendarDay,
    mealSlot: z.string().max(32).min(1),
    position: z.number().int().min(0),
    sourceKind: z.enum(ENTRY_SOURCES),
    amount: Amount,
    unit: Unit,
    snapshot: z.object({
      ...FoodSnapshot.shape,
      foodId: z.uuid(),
      source: z.literal('recipe'),
      packageQuantity: z.null(),
    }),
    estimated: z.boolean(),
    note: Note.nullable(),
    partOf: z.uuid().nullable(),
    createdAt: z.iso.datetime(),
  }),
})

export type PackInput = z.infer<typeof PackInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const diaryEntries = {
  add: endpoint({
    method: 'POST',
    path: '/api/v1/diary-entries',
    body: EntryInput,
    answer: z.object({ item: Entry }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'unknown_meal', 'nothing_to_log', 'not_found', ...AMOUNT_ERRORS],
  }),
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/diary-entries/[id]',
    params: z.object({ id: z.guid('entry not found') }),
    body: EntryChangeInput,
    answer: z.object({ item: Entry }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal', 'invalid_amount', ...AMOUNT_ERRORS],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/diary-entries/[id]',
    params: z.object({ id: z.guid('entry not found') }),
    answer: Done,
    errors: ['not_found'],
  }),
  move: endpoint({
    method: 'POST',
    path: '/api/v1/diary-entries/[id]/move',
    params: z.object({ id: z.guid('entry not found') }),
    body: EntryPlaceInput,
    answer: Done,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal'],
  }),
  duplicate: endpoint({
    method: 'POST',
    path: '/api/v1/diary-entries/[id]/duplicate',
    params: z.object({ id: z.guid('entry not found') }),
    body: TwinPlaceInput,
    answer: z.object({ item: Entry }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal'],
  }),
  copy: endpoint({
    method: 'POST',
    path: '/api/v1/diary-entries/copy',
    body: CopyInput,
    answer: z.object({ items: z.array(Entry) }),
    errors: ['invalid_json', 'invalid_input', 'unknown_meal'],
  }),
  unpack: endpoint({
    method: 'POST',
    path: '/api/v1/diary-entries/[id]/unpack',
    params: z.object({ id: z.guid('entry not found') }),
    answer: Unpacked,
    errors: ['not_found', 'not_a_recipe'],
  }),
  pack: endpoint({
    method: 'POST',
    path: '/api/v1/diary-entries/pack',
    body: PackInput,
    answer: z.object({ item: Entry }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'meal_changed', ...AMOUNT_ERRORS],
  }),
}
