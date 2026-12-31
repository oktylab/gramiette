import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { CalendarDay } from '@/shared/schemas/profile/fields'
import { LoggedFood } from '@/shared/schemas/foods/foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FrequentFoods = z.object({
  today: CalendarDay,
  meal: z
    .string()
    .regex(/^[a-z0-9_-]{0,32}$/, 'Unknown meal')
    .optional(),
})

export type FrequentFoods = z.infer<typeof FrequentFoods>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FrequentFood = z.object({ ...LoggedFood.shape, times: z.number() })

export type FrequentFood = z.infer<typeof FrequentFood>

export const UsedAmount = z.object({ amount: z.number(), unit: z.string(), times: z.number() })

export type UsedAmount = z.infer<typeof UsedAmount>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const loggedFoods = {
  recent: endpoint({
    method: 'GET',
    path: '/api/v1/logged-foods/recent',
    answer: z.object({ items: z.array(LoggedFood) }),
    errors: [],
  }),
  frequent: endpoint({
    method: 'GET',
    path: '/api/v1/logged-foods/frequent',
    query: FrequentFoods,
    queryRefusal: 'invalid_date',
    fieldRefusals: { meal: 'invalid_meal' },
    answer: z.object({ items: z.array(FrequentFood) }),
    errors: ['invalid_date', 'invalid_meal'],
  }),
  amounts: endpoint({
    method: 'GET',
    path: '/api/v1/logged-foods/[id]/amounts',
    params: z.object({ id: z.guid('food not found') }),
    answer: z.object({ items: z.array(UsedAmount) }),
    errors: ['not_found'],
  }),
}
