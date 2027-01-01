import { z } from 'zod'
import { APP } from '@/shared/config/system/app'
import { CalendarDay, FileInput } from '@/shared/schemas/profile/fields'
import { endpoint } from '@/shared/core/endpoint'
import { CSV_KINDS, type PersonalKind } from '@/shared/enums/dataFiles'
import { FOOD_SOURCES } from '@/shared/enums/foodSources'
import { FOOD_ICONS } from '@/shared/enums/foodIcons'
import { Recipe } from '@/shared/schemas/foods/food'
import { MyServing } from '@/shared/schemas/foods/servings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Row = z.record(z.string(), z.unknown())

const Rows = z.array(Row).default([])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const PersonalRows = z.object({
  records: Rows,
  diaryEntries: Rows,
  keptFoods: Rows,
  photos: Rows,
  activities: Rows,
} satisfies Record<PersonalKind, typeof Rows>)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const KeptFoodIn = z.looseObject({
  foodId: z.guid(),
  servings: z.array(MyServing.omit({ foodId: true }).extend({ id: z.guid() })).default([]),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ExportFile = z.object({
  format: z.literal(`${APP.id}-export`),
  version: z.number().int().min(APP.oldestExportVersion).max(APP.exportVersion),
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
        recipe: Recipe.nullable().default(null),
        barcodes: z.array(z.string().max(20)).max(50).default([]),
      }),
    )
    .default([]),
  ...PersonalRows.shape,
  keptFoods: z.array(KeptFoodIn).default([]),
  activities: z.array(z.unknown()).default([]),
  recentSearches: z.array(z.string()).default([]),
})

export type ExportFile = z.infer<typeof ExportFile>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const OlderExportFile = z.object({
  format: ExportFile.shape.format,
  version: z.number().lt(APP.oldestExportVersion),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Imported = z.object({
  imported: z.record(z.string(), z.number()),
  ignored: z.array(z.string()),
})

export type Imported = z.infer<typeof Imported>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FilledDay = z.object({ date: CalendarDay, rows: z.number().int() })

export type FilledDay = z.infer<typeof FilledDay>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const dataFiles = {
  export: endpoint({
    method: 'GET',
    path: '/api/v1/data-files/export',
    query: z.object({
      format: z.string().optional(),
      kind: z.string().default('diary'),
      from: CalendarDay.default('0001-01-01'),
      to: CalendarDay.default('9999-12-31'),
    }),
    answer: 'file',
    errors: ['bad_kind', 'invalid_input'],
  }),
  days: endpoint({
    method: 'GET',
    path: '/api/v1/data-files/days',
    query: z.object({ kind: z.enum(CSV_KINDS) }),
    answer: z.object({ items: z.array(FilledDay) }),
    errors: ['invalid_input'],
  }),
  import: endpoint({
    method: 'POST',
    path: '/api/v1/data-files/import',
    body: FileInput,
    answer: Imported,
    errors: ['invalid_json', 'bad_export', 'older_version'],
  }),
}
