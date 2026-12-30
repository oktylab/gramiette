import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import { ById } from './fields'
import { LoggedFood } from './foods'

export const FrequentFoods = z.object({
  today: CalendarDay.default(() => new Date().toISOString().slice(0, 10)),
  meal: z.string().optional(),
})

export type FrequentFoods = z.infer<typeof FrequentFoods>

export const FrequentFood = z.object({ ...LoggedFood.shape, times: z.number() })

export type FrequentFood = z.infer<typeof FrequentFood>

export const UsedAmount = z.object({ amount: z.number(), unit: z.string(), times: z.number() })

export type UsedAmount = z.infer<typeof UsedAmount>

export const habits = {
  recent: endpoint({
    method: 'GET',
    path: '/api/v1/foods/recent',
    answer: z.object({ items: z.array(LoggedFood) }),
    errors: [],
  }),
  frequent: endpoint({
    method: 'GET',
    path: '/api/v1/foods/frequent',
    query: FrequentFoods,
    queryRefusal: 'invalid_date',
    answer: z.object({ items: z.array(FrequentFood) }),
    errors: ['invalid_date', 'invalid_meal'],
  }),
  amounts: endpoint({
    method: 'GET',
    path: '/api/v1/foods/[id]/amounts',
    params: ById('food'),
    answer: z.object({ items: z.array(UsedAmount) }),
    errors: ['not_found'],
  }),
}
