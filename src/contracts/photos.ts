import { z } from 'zod'
import { PHOTO } from '@/config/photos'
import { endpoint } from '@/core/endpoint'
import { photoIdIn } from '@/domain/photos'
import { ById } from './common'

// A photo of one's own, never an address on the internet.
export const PhotoAddress = z.string().refine((address) => z.guid().safeParse(photoIdIn(address)).success)

// As base64 every JPEG begins like this.
const Jpeg = z
  .string()
  .max(PHOTO.letters)
  .regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/)

// A photo is never changed: another one gets another id. One that nothing points to goes at a later start.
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
