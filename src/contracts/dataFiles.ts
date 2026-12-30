import { z } from 'zod'
import { APP } from '@/config/app'
import { endpoint } from '@/core/endpoint'
import { OLDER_KINDS } from '@/domain/activity'
import type { PersonalKind } from '@/domain/dataFile'
import { FOOD_SOURCES } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { NutrientMap } from '@/domain/nutrients'
import { BasisUnit } from '@/domain/units'
import { ActivityInput } from './activities'
import { CheckIn } from './checkIns'
import { MyServing } from './servings'

export const CsvKind = z.enum(['diary', 'weights', 'measurements', 'days'])

export type CsvKind = z.infer<typeof CsvKind>

const Row = z.record(z.string(), z.unknown())

const Rows = z.array(Row).default([])

export const PersonalRows = z.object({
  goals: Rows,
  planDays: Rows,
  days: Rows,
  bodyReadings: Rows,
  recipes: Rows,
  diaryEntries: Rows,
  keptFoods: Rows,
  photos: Rows,
  activities: Rows,
} satisfies Record<PersonalKind, typeof Rows>)

const FoodIn = z.object({
  foodId: z.guid().nullish().default(null),
  recipeId: z.guid().nullish().default(null),
  amount: z.number().positive(),
  unit: z.string(),
  snapshot: z.looseObject({ name: z.string(), basisUnit: BasisUnit, nutrients: NutrientMap }),
})

const PlanDayIn = z.looseObject({ checkIn: CheckIn.omit({ id: true, date: true }).nullish() })

const KeptFoodIn = z.looseObject({
  foodId: z.guid(),
  servings: z.array(MyServing.omit({ foodId: true }).extend({ id: z.guid() })).default([]),
})

const { distanceM, outline, track, fixes, corrections, fromApp } = ActivityInput.shape

const ActivityIn = z.looseObject({
  kind: z
    .string()
    .transform((kind) => OLDER_KINDS[kind] ?? kind)
    .pipe(ActivityInput.shape.kind),
  distanceM,
  outline,
  track,
  fixes: fixes.catch(null),
  corrections: corrections.catch([]),
  fromApp: fromApp.catch(null),
})

const ActivitiesIn = z
  .array(z.unknown())
  .default([])
  .transform((rows) => rows.flatMap((row) => ActivityIn.safeParse(row).data ?? []))

const Always = z.object({
  format: z.literal(`${APP.id}-export`),
  exportedAt: z.unknown().optional(),
  profile: z.looseObject({
    createdAt: z.string().pipe(z.coerce.date()).optional(),
    settings: z.unknown().optional(),
  }),
  foods: z
    .array(
      z.looseObject({
        id: z.guid(),
        source: z.enum(FOOD_SOURCES),
        sourceId: z.string(),
        name: z.string(),
        category: z.string().nullish(),
        icon: z.enum(FOOD_ICONS).optional().catch(undefined),
        countries: z.array(z.string().regex(/^[A-Z]{2}$/)).catch([]),
        own: z.boolean().default(false),
        barcodes: z.array(z.string().max(20)).max(50).default([]),
      }),
    )
    .default([]),
})

export const ExportFile = z.object({
  ...Always.shape,
  version: z.literal(2),
  ...PersonalRows.shape,
  planDays: z.array(PlanDayIn).default([]),
  keptFoods: z.array(KeptFoodIn).default([]),
  activities: ActivitiesIn,
  recipes: z
    .array(z.looseObject({ id: z.guid(), servings: z.number().default(1), ingredients: z.array(FoodIn).default([]) }))
    .default([]),
  recentSearches: z.array(z.string()).default([]),
})

export type ExportFile = z.infer<typeof ExportFile>

export const FirstExportFile = z.object({
  ...Always.shape,
  version: z.literal(1),
  ...PersonalRows.omit({ bodyReadings: true, planDays: true, keptFoods: true, activities: true }).shape,
  bodyWeights: Rows,
  bodyMeasurements: Rows,
  recipeIngredients: z.array(z.looseObject({ recipeId: z.guid(), ingredientRecipeId: z.guid().nullish() })).default([]),
  savedMeals: Rows,
  nutritionTargets: Rows,
  checkIns: Rows,
  favouriteFoods: Rows,
  userServings: Rows,
  recentSearches: Rows,
})

export type FirstExportFile = z.infer<typeof FirstExportFile>

export const Imported = z.object({
  imported: z.record(z.string(), z.number()),
  ignored: z.array(z.string()),
})

export type Imported = z.infer<typeof Imported>

export const dataFiles = {
  export: endpoint({
    method: 'GET',
    path: '/api/v1/me/export',
    query: z.object({
      format: z.string().optional(),
      kind: z.string().default('diary'),
    }),
    answer: 'file',
    errors: ['bad_kind'],
  }),
  import: endpoint({
    method: 'POST',
    path: '/api/v1/me/import',
    body: z.unknown(),
    answer: Imported,
    errors: ['invalid_json', 'bad_export'],
  }),
}
