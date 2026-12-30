import { z } from 'zod'
import { FOOD_SOURCE_IDS } from '@/config/foodSources'
import { endpoint } from '@/core/endpoint'
import { LicenseInfo } from '@/domain/food'
import { Done } from './fields'

export const Source = z.object({
  id: z.enum(FOOD_SOURCE_IDS),
  name: z.string(),
  live: z.boolean(),
  license: LicenseInfo,
})

export type Source = z.infer<typeof Source>

export const sources = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/sources',
    answer: z.object({ sources: z.array(Source) }),
    errors: [],
  }),
  bring: endpoint({
    method: 'POST',
    path: '/api/v1/sources',
    answer: Done,
    errors: ['provider_network', 'provider_http'],
  }),
}
