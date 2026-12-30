import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import { NUTRIENT_CODES, NutrientMap } from '@/domain/nutrients'
import { MacroTargets } from '@/domain/targets'
import { DayRange } from './fields'

const HistoryDay = z.object({
  date: CalendarDay,
  logged: z.boolean(),
  entries: z.number(),
  meals: z.number(),
  water: z.number(),
  food: NutrientMap,
  mealProtein: z.array(z.number()),
  partial: z.array(z.enum(NUTRIENT_CODES)),
  incomplete: z.boolean(),
  estimatedShare: z.number(),
  targets: MacroTargets.nullable(),
})

const Average = z.object({
  period: z.string(),
  days: z.number(),
  loggedDays: z.number(),
  incompleteDays: z.number(),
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
