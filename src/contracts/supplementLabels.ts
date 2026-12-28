import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { PROVIDER_ERRORS } from '@/core/errors'
import { Supplement } from './supplements'
import { typed } from './typed'

const FoundLabel = z.object({
  id: z.string(),
  brand: z.string(),
  name: z.string(),
  /** no longer sold */
  offMarket: z.boolean(),
})
export type FoundLabel = z.infer<typeof FoundLabel>

// The label database of the NIH. Asked by a button, never for every letter.
export const supplementLabels = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/supplements/dsld',
    query: z.object({ q: typed(120).min(2) }),
    answer: z.object({ items: z.array(FoundLabel) }),
    errors: ['invalid_input', ...PROVIDER_ERRORS],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/supplements/dsld/[labelId]',
    params: z.object({ labelId: z.string().regex(/^\d+$/, 'label not found') }),
    answer: z.object({ supplement: Supplement }),
    status: 201,
    errors: ['not_found', ...PROVIDER_ERRORS],
  }),
}
