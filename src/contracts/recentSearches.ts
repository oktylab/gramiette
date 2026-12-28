import { z } from 'zod'
import { endpoint } from '@/core/endpoint'

export const recentSearches = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/foods/recent-searches',
    answer: z.object({ items: z.array(z.string()) }),
    errors: [],
  }),
}
