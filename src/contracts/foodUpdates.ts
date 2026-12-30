import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { PROVIDER_ERRORS } from '@/core/errors'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { ById } from './fields'
import { Food } from './foods'

export const FoodCheck = z.object({
  status: z.enum(['same', 'changed', 'units', 'gone']),
  changes: z.array(
    z.object({ code: z.enum(NUTRIENT_CODES), before: z.number().nullable(), after: z.number().nullable() }),
  ),
})

export type FoodCheck = z.infer<typeof FoodCheck>

const REFUSED = ['not_found', 'not_refreshable', ...PROVIDER_ERRORS] as const

export const foodUpdates = {
  check: endpoint({
    method: 'GET',
    path: '/api/v1/foods/[id]/refresh',
    params: ById('food'),
    answer: FoodCheck,
    errors: REFUSED,
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/foods/[id]/refresh',
    params: ById('food'),
    answer: z.object({ food: Food }),
    errors: ['gone', ...REFUSED],
  }),
}
