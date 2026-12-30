import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { PROVIDER_ERRORS } from '@/core/errors'
import { typed } from './fields'
import { Food } from './foods'

export const ProductSearch = z.object({
  q: typed(120).min(2),
  again: z.boolean().default(false),
})

export type ProductSearch = z.infer<typeof ProductSearch>

export const products = {
  list: endpoint({
    method: 'POST',
    path: '/api/v1/foods/external-search',
    body: ProductSearch,
    answer: z.object({ items: z.array(Food) }),
    errors: ['invalid_json', 'invalid_input', 'superseded', ...PROVIDER_ERRORS],
  }),
}
