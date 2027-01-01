import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { PROVIDER_ERRORS } from '@/shared/enums/errors'
import { NUTRIENT_CODES } from '@/shared/enums/nutrients'

import { Food } from './foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FoodCheck = z.object({
  status: z.enum(['same', 'changed', 'units', 'gone']),
  changes: z.array(
    z.object({ code: z.enum(NUTRIENT_CODES), before: z.number().nullable(), after: z.number().nullable() }),
  ),
})

export type FoodCheck = z.infer<typeof FoodCheck>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foodUpdates = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/food-updates/[id]',
    params: z.object({ id: z.guid('food not found') }),
    answer: FoodCheck,
    errors: ['not_found', 'not_refreshable', ...PROVIDER_ERRORS],
  }),
  apply: endpoint({
    method: 'POST',
    path: '/api/v1/food-updates/[id]/apply',
    params: z.object({ id: z.guid('food not found') }),
    answer: z.object({ item: Food }),
    errors: ['gone', 'not_found', 'not_refreshable', ...PROVIDER_ERRORS],
  }),
}
