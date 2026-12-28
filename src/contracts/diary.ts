import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { FOOD_ICONS } from '@/domain/foodIcons'
import { CalendarDay } from './common'
import { DayInfo } from './days'
import { Entry } from './diaryEntries'
import { Intake } from './intakes'
import { NutrientMap, Totals } from './nutrition'

// With the picture and the drawing its food has now, which are not part of the copy an entry keeps.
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
    /** what counts toward the water goal, wherever it was logged */
    ml: z.number(),
    /** how much of `ml` was drunk with a meal */
    mealMl: z.number(),
    subtotal: Totals,
  }),
  supplementIntakes: z.array(Intake),
  totals: z.object({ food: Totals, supplements: Totals, combined: Totals }),
  /** the intakes whose product was logged as a food as well */
  possibleDoubleCount: z.array(z.guid()),
  day: DayInfo,
})
export type DiaryDay = z.infer<typeof DiaryDay>

export const AverageMeal = z.object({
  /** 'own': the mean of the person's own days; 'typical': a usual share of their target or of a reference day */
  basis: z.enum(['own', 'typical']),
  /** how many days have this meal */
  days: z.number(),
  /** whether a typical one comes from the person's own target */
  fromTargets: z.boolean(),
  /** of a whole day, 0 to 1 */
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
  /** kcal of that amount */
  energy: z.number().nullable(),
  /** the name of the food in the meal it usually comes with */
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
    /** by meal */
    answer: z.object({ meals: z.record(z.string(), z.array(Companion)) }),
    errors: ['invalid_date'],
  }),
}
