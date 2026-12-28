import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { PROVIDER_ERRORS } from '@/core/errors'
import { Food } from './foods'
import { typed } from './typed'

export const ProductSearch = z.object({
  q: typed(120).min(2),
  /** the person pressed "Try again" */
  again: z.boolean().default(false),
})
export type ProductSearch = z.infer<typeof ProductSearch>

// Packaged foods of Open Food Facts, searched while a person types.
export const products = {
  list: endpoint({
    method: 'POST',
    path: '/api/v1/foods/external-search',
    body: ProductSearch,
    answer: z.object({ items: z.array(Food) }),
    errors: ['invalid_json', 'invalid_input', 'superseded', ...PROVIDER_ERRORS],
  }),
}
