import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { Done } from '@/shared/schemas/profile/fields'
import { LoggedFood } from './foods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const favourites = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/favourites',
    answer: z.object({ items: z.array(LoggedFood) }),
    errors: [],
  }),
  save: endpoint({
    method: 'PUT',
    path: '/api/v1/favourites/[id]',
    params: z.object({ id: z.guid('food not found') }),
    answer: Done,
    errors: ['not_found'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/favourites/[id]',
    params: z.object({ id: z.guid('food not found') }),
    answer: Done,
    errors: ['not_found'],
  }),
}
