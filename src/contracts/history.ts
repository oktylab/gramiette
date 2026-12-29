import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { CalendarDay, DayRange } from './common'
import { MacroTargets } from './macroTargets'
import { NutrientMap } from './nutrition'

const HistoryDay = z.object({
  date: CalendarDay,
  logged: z.boolean(),
  entries: z.number(),
  /** drinks are none */
  meals: z.number(),
  /** ml */
  water: z.number(),
  food: NutrientMap,
  /** g of protein, a number for each meal of which it is known, in no order */
  mealProtein: z.array(z.number()),
  /** nutrients some food of the day does not state: the sum is the least it can be */
  partial: z.array(z.enum(NUTRIENT_CODES)),
  /** the energy of some food is not known */
  incomplete: z.boolean(),
  /** 0 to 1: the share of entries somebody guessed */
  estimatedShare: z.number(),
  targets: MacroTargets.nullable(),
})

const Average = z.object({
  /** first day of the week, or 2026-10 */
  period: z.string(),
  days: z.number(),
  loggedDays: z.number(),
  incompleteDays: z.number(),
  /** a day, over the logged days that know the nutrient */
  average: NutrientMap,
})

export const History = z.object({
  from: CalendarDay,
  to: CalendarDay,
  days: z.array(HistoryDay),
  weeks: z.array(Average),
  months: z.array(Average),
  consistency: z.object({
    days: z.number(),
    loggedDays: z.number(),
    share: z.number(),
    averageMealsPerLoggedDay: z.number(),
    currentStreak: z.number(),
    incompleteDays: z.number(),
  }),
  bodyWeights: z.array(z.object({ date: CalendarDay, weightKg: z.number() })),
  weightGoalKg: z.number().nullable(),
})
export type History = z.infer<typeof History>

const FirstDays = z.object({
  /** null when nothing was ever logged */
  food: CalendarDay.nullable(),
  weight: CalendarDay.nullable(),
})
export type FirstDays = z.infer<typeof FirstDays>

export const history = {
  start: endpoint({ method: 'GET', path: '/api/v1/analytics/start', answer: FirstDays, errors: [] }),
  get: endpoint({
    method: 'GET',
    path: '/api/v1/analytics/history',
    query: DayRange,
    queryRefusal: 'invalid_range',
    answer: History,
    errors: ['invalid_range'],
  }),
}
