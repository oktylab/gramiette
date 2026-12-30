import { z } from 'zod'
import { MOST_AMOUNT } from '@/config/limits'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import { ENTRY_SOURCES } from '@/domain/entries'
import { FoodSnapshot } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { PhotoAddress } from '@/domain/photos'
import { BasisUnit, MeasuredUnit } from '@/domain/units'
import { AMOUNT_ERRORS } from './amountErrors'
import { ById, Done, MealSlot, above0, named, text, word } from './fields'

const MOST_UNPACKED = 60

const Amount = above0(MOST_AMOUNT)

const Unit = word(64)

const Note = text(500)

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
  equivalentUnit: MeasuredUnit.nullable(),

  sourceKind: z.enum(ENTRY_SOURCES),
  snapshot: FoodSnapshot,
  foodId: z.guid().nullable(),
  recipeId: z.guid().nullable(),
  partOf: z.guid().nullable(),

  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type Entry = z.infer<typeof Entry>

const QuickFood = z.object({
  name: named(200),
  nutrients: z.record(z.string(), z.number().min(0).max(MOST_AMOUNT)),
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish(),
})

const LooseServing = z.object({ id: text(40), label: text(80), quantity: z.number().positive(), unit: BasisUnit })

const LooseFood = z.object({
  name: named(200),
  brand: text(120).nullish(),
  basisUnit: BasisUnit,
  nutrients: z.record(z.string(), z.number().min(0)),
  servings: z.array(LooseServing).max(20).default([]),
  defaultServingId: text(40).nullish(),
  source: text(40),
  sourceId: text(80).nullish(),
  license: text(80).nullish(),
  attribution: text(300).nullish(),
  imageUrl: PhotoAddress.nullish(),
  icon: z.enum(FOOD_ICONS).nullish(),
})

const Place = z.object({ date: CalendarDay, mealSlot: MealSlot })

export const EntryInput = z.object({
  ...Place.shape,
  amount: Amount,
  unit: Unit,
  estimated: z.boolean().default(false),
  note: Note.nullish(),
  sourceKind: z.enum(ENTRY_SOURCES).exclude(['ai_photo', 'import', 'saved_meal']).default('search'),
  foodId: z.uuid().nullish(),
  recipeId: z.uuid().nullish(),
  custom: QuickFood.nullish(),
  snapshot: LooseFood.nullish(),
  kept: FoodSnapshot.nullish(),
})

export type EntryInput = z.infer<typeof EntryInput>

export const EntryChange = z
  .object({ ...Place.shape, amount: Amount, unit: Unit, estimated: z.boolean(), note: Note.nullable() })
  .partial()

export type EntryChange = z.infer<typeof EntryChange>

const Meal = text(32).optional()

export const CopyInput = z.object({ fromDate: CalendarDay, toDate: CalendarDay, fromMeal: Meal, toMeal: Meal })

export type CopyInput = z.infer<typeof CopyInput>

export const NewPlace = z.object({ mealSlot: text(32), place: z.number().int().min(0) })

export type NewPlace = z.infer<typeof NewPlace>

export const TwinPlace = z.object({ date: CalendarDay.optional(), mealSlot: Meal })

export type TwinPlace = z.infer<typeof TwinPlace>

export const Unpacked = z.object({
  was: Entry,
  entries: z.array(Entry),
})

export type Unpacked = z.infer<typeof Unpacked>

export const PackInput = z.object({
  entryIds: z.array(z.uuid()).min(1).max(MOST_UNPACKED),
  was: z.object({
    id: z.uuid(),
    date: CalendarDay,
    mealSlot: MealSlot,
    position: z.number().int().min(0),
    sourceKind: z.enum(ENTRY_SOURCES),
    amount: Amount,
    unit: Unit,
    snapshot: z.object({
      ...FoodSnapshot.shape,
      foodId: z.null(),
      recipeId: z.uuid(),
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

export const diaryEntries = {
  add: endpoint({
    method: 'POST',
    path: '/api/v1/diary/entries',
    body: EntryInput,
    answer: z.object({ entry: Entry }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'unknown_meal', 'nothing_to_log', 'not_found', ...AMOUNT_ERRORS],
  }),
  change: endpoint({
    method: 'PATCH',
    path: '/api/v1/diary/entries/[id]',
    params: ById('entry'),
    body: EntryChange,
    answer: z.object({ entry: Entry }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal', 'invalid_amount', ...AMOUNT_ERRORS],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/diary/entries/[id]',
    params: ById('entry'),
    answer: Done,
    errors: ['not_found'],
  }),
  move: endpoint({
    method: 'POST',
    path: '/api/v1/diary/entries/[id]/move',
    params: ById('entry'),
    body: NewPlace,
    answer: Done,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal'],
  }),
  duplicate: endpoint({
    method: 'POST',
    path: '/api/v1/diary/entries/[id]/duplicate',
    params: ById('entry'),
    body: TwinPlace,
    answer: z.object({ entry: Entry }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unknown_meal'],
  }),
  copy: endpoint({
    method: 'POST',
    path: '/api/v1/diary/copy',
    body: CopyInput,
    answer: z.object({ entries: z.array(Entry) }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'unknown_meal'],
  }),
  unpack: endpoint({
    method: 'POST',
    path: '/api/v1/diary/entries/[id]/unpack',
    params: ById('entry'),
    answer: Unpacked,
    errors: ['not_found', 'not_a_recipe', 'recipe_deleted'],
  }),
  pack: endpoint({
    method: 'POST',
    path: '/api/v1/diary/entries/pack',
    body: PackInput,
    answer: z.object({ entry: Entry }),
    errors: ['invalid_json', 'invalid_input', 'not_found', 'meal_changed', ...AMOUNT_ERRORS],
  }),
}
