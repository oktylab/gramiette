import { z } from 'zod'
import { FOOD_SOURCE_IDS } from '@/config/foodSources'
import { endpoint } from '@/core/endpoint'
import { Done } from './common'

const License = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  attribution: z.string(),
  imageLicense: z.string().optional(),
})

export const Source = z.object({
  id: z.enum([...FOOD_SOURCE_IDS, 'dsld']),
  name: z.string(),
  /** asked over the network, not in the app */
  live: z.boolean(),
  license: License,
})
export type Source = z.infer<typeof Source>

export const sources = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/sources',
    answer: z.object({ sources: z.array(Source) }),
    errors: [],
  }),
  /** the tables that are switched on, here before it answers */
  bring: endpoint({
    method: 'POST',
    path: '/api/v1/sources',
    answer: Done,
    errors: ['provider_network', 'provider_http'],
  }),
}
