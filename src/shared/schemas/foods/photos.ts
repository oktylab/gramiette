import { z } from 'zod'
import { PHOTO } from '@/shared/config/foods/photos'
import { endpoint } from '@/shared/core/endpoint'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const PhotoInput = z.object({
  data: z
    .string()
    .max(PHOTO.letters)
    .regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/),
})

export type PhotoInput = z.infer<typeof PhotoInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const photos = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/photos/[id]',
    params: z.object({ id: z.guid('photo not found') }),
    answer: z.object({ item: z.string() }),
    errors: ['not_found'],
  }),
  add: endpoint({
    method: 'POST',
    path: '/api/v1/photos',
    body: PhotoInput,
    answer: z.object({ item: z.guid() }),
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
}
