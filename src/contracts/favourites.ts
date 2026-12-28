import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { LoggedFood } from './foods'

const ByFood = z.object({ foodId: z.guid('food not found') })

export const favourites = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/favourites',
    answer: z.object({ items: z.array(LoggedFood) }),
    errors: [],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/favourites/[foodId]',
    params: ByFood,
    answer: z.object({ favourite: z.literal(true) }),
    errors: ['not_found'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/favourites/[foodId]',
    params: ByFood,
    answer: z.object({ favourite: z.literal(false) }),
    errors: ['not_found'],
  }),
}
