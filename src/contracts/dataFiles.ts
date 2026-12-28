import { z } from 'zod'
import { APP } from '@/config/app'
import { endpoint } from '@/core/endpoint'
import type { PersonalKind } from '@/domain/dataFile'
import { FOOD_SOURCES } from '@/domain/food'
import { FOOD_ICONS } from '@/domain/foodIcons'

export const CsvKind = z.enum(['diary', 'weights', 'intakes', 'measurements', 'days'])
export type CsvKind = z.infer<typeof CsvKind>

const Row = z.record(z.string(), z.unknown())
export const Rows = z.array(Row).default([])

export const PersonalRows = z.object({
  goals: Rows,
  nutritionTargets: Rows,
  checkIns: Rows,
  days: Rows,
  bodyWeights: Rows,
  bodyMeasurements: Rows,
  recipes: Rows,
  savedMeals: Rows,
  diaryEntries: Rows,
  favouriteFoods: Rows,
  userServings: Rows,
  recentSearches: Rows,
  userSupplements: Rows,
  supplementIntakes: Rows,
  photos: Rows,
} satisfies Record<PersonalKind, typeof Rows>)

// People keep these files, so no name in here may change within version 1. What a row holds is checked against its table.
export const ExportFile = z.object({
  format: z.literal(`${APP.id}-export`),
  version: z.literal(1),
  exportedAt: z.unknown().optional(),
  profile: z.looseObject({
    /** since when the diary is kept */
    createdAt: z.string().pipe(z.coerce.date()).optional(),
    settings: z.unknown().optional(),
  }),
  /** the foods and supplements the other rows point to: another phone has them under other ids */
  foods: z
    .array(
      z.looseObject({
        id: z.guid(),
        source: z.enum(FOOD_SOURCES),
        sourceId: z.string(),
        name: z.string(),
        category: z.string().nullish(),
        /** a file of an early version has none */
        icon: z.enum(FOOD_ICONS).optional().catch(undefined),
        countries: z.array(z.string().regex(/^[A-Z]{2}$/)).catch([]),
        /** the person made it */
        own: z.boolean().default(false),
        barcodes: z.array(z.string().max(20)).max(50).default([]),
      }),
    )
    .default([]),
  supplements: z
    .array(
      z.looseObject({
        id: z.guid(),
        source: z.enum(['dsld', 'user', 'off']),
        sourceId: z.string(),
        own: z.boolean().default(false),
        ingredients: Rows,
      }),
    )
    .default([]),
  ...PersonalRows.shape,
  recipeIngredients: z.array(z.looseObject({ recipeId: z.guid(), ingredientRecipeId: z.guid().nullish() })).default([]),
})
export type ExportFile = z.infer<typeof ExportFile>

export const Imported = z.object({
  /** rows of each kind */
  imported: z.record(z.string(), z.number()),
  /** what this version does not know of the profile and the settings, and left out */
  ignored: z.array(z.string()),
})
export type Imported = z.infer<typeof Imported>

export const dataFiles = {
  export: endpoint({
    method: 'GET',
    path: '/api/v1/me/export',
    query: z.object({
      /** `csv` is one kind of record as a table, anything else everything as JSON */
      format: z.string().optional(),
      kind: z.string().default('diary'),
    }),
    answer: 'file',
    errors: ['bad_kind'],
  }),
  /** replaces everything the person has here; a file that does not fit changes nothing */
  import: endpoint({
    method: 'POST',
    path: '/api/v1/me/import',
    body: z.unknown(),
    answer: Imported,
    errors: ['invalid_json', 'bad_export'],
  }),
}
