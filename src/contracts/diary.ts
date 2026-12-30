import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { DayInfo } from '@/domain/dayInfo'
import { CalendarDay } from '@/domain/days'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { NutrientMap } from '@/domain/nutrients'
import { Entry } from './diaryEntries'
import { Totals } from './nutrition'

export const DayEntry = z.object({
  ...Entry.shape,
  imageUrl: z.string().nullable(),
  imageLicense: z.string().nullable(),
  icon: z.enum(FOOD_ICONS),
})

export type DayEntry = z.infer<typeof DayEntry>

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

export const AverageMeal = z.object({
  basis: z.enum(['own', 'typical']),
  days: z.number(),
  fromTargets: z.boolean(),
  share: z.number(),
  nutrients: NutrientMap,
})

export type AverageMeal = z.infer<typeof AverageMeal>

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

export const diary = {
  day: endpoint({
    method: 'GET',
    path: '/api/v1/diary/[date]',
    params: z.object({ date: CalendarDay }),
    paramsRefusal: 'invalid_date',
    answer: DiaryDay,
    errors: ['invalid_date'],
  }),
  average: endpoint({
    method: 'GET',
    path: '/api/v1/diary/average',
    query: z.object({ date: CalendarDay, meal: z.string().default('') }),
    queryRefusal: 'invalid_date',
    answer: AverageMeal,
    errors: ['invalid_date', 'not_found'],
  }),
  companions: endpoint({
    method: 'GET',
    path: '/api/v1/diary/companions',
    query: z.object({ date: CalendarDay }),
    queryRefusal: 'invalid_date',
    answer: z.object({ meals: z.record(z.string(), z.array(Companion)) }),
    errors: ['invalid_date'],
  }),
}
