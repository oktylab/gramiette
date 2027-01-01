import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { DayInfo } from './days'
import { CalendarDay } from '@/shared/schemas/profile/fields'
import { FOOD_ICONS } from '@/shared/enums/foodIcons'
import { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { Entry } from './diaryEntries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const Totals = z.object({
  totals: NutrientMap,
  flags: NutrientFlags,
  missing: NutrientMap,
  count: z.number(),
})

export type Totals = z.infer<typeof Totals>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const DayEntry = z.object({
  ...Entry.shape,
  imageUrl: z.string().nullable(),
  imageLicense: z.string().nullable(),
  icon: z.enum(FOOD_ICONS),
})

export type DayEntry = z.infer<typeof DayEntry>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const DiaryDay = z.object({
  date: CalendarDay,
  meals: z.array(z.object({ id: z.string(), name: z.string(), entries: z.array(DayEntry), subtotal: Totals })),
  drinks: z.object({
    entries: z.array(z.object({ ...DayEntry.shape, ml: z.number() })),
    ml: z.number(),
    mealMl: z.number(),
    subtotal: Totals,
  }),
  totals: Totals,
  day: DayInfo,
})

export type DiaryDay = z.infer<typeof DiaryDay>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const AverageMeal = z.object({
  basis: z.enum(['own', 'typical']),
  days: z.number(),
  fromTargets: z.boolean(),
  share: z.number(),
  nutrients: NutrientMap,
})

export type AverageMeal = z.infer<typeof AverageMeal>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Companion = z.object({
  foodId: z.guid(),
  name: z.string(),
  imageUrl: z.string().nullable(),
  icon: z.enum(FOOD_ICONS),
  amount: z.number(),
  unit: z.string(),
  energy: z.number().nullable(),
  with: z.string(),
})

export type Companion = z.infer<typeof Companion>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Companions = z.record(z.string(), z.array(Companion))

export type Companions = z.infer<typeof Companions>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const diary = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/diary/[date]',
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_date',
    answer: DiaryDay,
    errors: ['invalid_date'],
  }),
  average: endpoint({
    method: 'GET',
    path: '/api/v1/diary/[date]/average',
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_date',
    query: z.object({ meal: z.string().default('') }),
    answer: AverageMeal,
    errors: ['invalid_date', 'not_found'],
  }),
  companions: endpoint({
    method: 'GET',
    path: '/api/v1/diary/[date]/companions',
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_date',
    answer: Companions,
    errors: ['invalid_date'],
  }),
}
