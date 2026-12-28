import { z } from 'zod'
import { WEIGHT_KG } from '@/config/body'
import { endpoint } from '@/core/endpoint'
import { READING_SOURCES } from '@/domain/body'
import { ById, CalendarDay, DayRange, Done } from './common'
import { ReadingOrigin } from './readingOrigin'
import { text } from './typed'

export const Weight = z.object({
  id: z.guid(),
  date: CalendarDay,
  weightKg: z.number(),
  note: z.string().nullable(),
  source: z.enum(READING_SOURCES),
  sourceApp: z.string().nullable(),
})
export type Weight = z.infer<typeof Weight>

export const WeightInput = z.object({
  date: CalendarDay,
  weightKg: z.number().min(WEIGHT_KG.least).max(WEIGHT_KG.most),
  note: text(200).nullish(),
  ...ReadingOrigin.shape,
})
export type WeightInput = z.infer<typeof WeightInput>

export const bodyWeights = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/body-weights',
    query: DayRange,
    queryRefusal: 'invalid_range',
    answer: z.object({ items: z.array(Weight) }),
    errors: ['invalid_range'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/body-weights',
    body: WeightInput,
    answer: z.object({ item: Weight }),
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/body-weights/[id]',
    params: ById('weight'),
    answer: Done,
    errors: ['not_found'],
  }),
}
