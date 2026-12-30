import { z } from 'zod'
import { PHOTO } from '@/config/photos'
import { endpoint } from '@/core/endpoint'
import { ById } from './fields'

const Jpeg = z
  .string()
  .max(PHOTO.letters)
  .regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/)

export const photos = {
  get: endpoint({
    method: 'GET',
    path: '/api/v1/photos/[id]',
    params: ById('photo'),
    answer: z.object({ data: z.string() }),
    errors: ['not_found'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/photos',
    body: z.object({ data: Jpeg }),
    answer: z.object({ id: z.guid() }),
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
}
