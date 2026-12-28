import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { PROVIDER_ERRORS } from '@/core/errors'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { ById } from './common'
import { Food } from './foods'

export const FoodCheck = z.object({
  /** units: the values are now stated per another unit; gone: Open Food Facts no longer has it */
  status: z.enum(['same', 'changed', 'units', 'gone']),
  changes: z.array(
    z.object({ code: z.enum(NUTRIENT_CODES), before: z.number().nullable(), after: z.number().nullable() }),
  ),
})
export type FoodCheck = z.infer<typeof FoodCheck>

const REFUSED = ['not_found', 'not_refreshable', ...PROVIDER_ERRORS] as const

// A product compared with what Open Food Facts says about it today.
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
