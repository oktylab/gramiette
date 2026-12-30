import { z } from 'zod'
import { LETTERS } from '@/config/limits'
import { endpoint } from '@/core/endpoint'
import { MeasuredUnit } from '@/domain/units'
import { Done, above0, named } from './fields'

export const MyServing = z.object({
  id: z.string().startsWith('u-'),
  foodId: z.guid(),
  label: z.string(),
  quantity: z.number(),
  unit: MeasuredUnit,
})

export type MyServing = z.infer<typeof MyServing>

export const ServingInput = z.object({
  foodId: z.uuid(),
  label: named(LETTERS.portion),
  quantity: above0(10_000),
  unit: MeasuredUnit,
})

export type ServingInput = z.infer<typeof ServingInput>

const ById = z.object({
  id: z
    .string()
    .transform((id) => id.replace(/^u-/, ''))
    .pipe(z.guid('Portion not found')),
})

export const servings = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/me/servings',
    answer: z.object({ items: z.array(MyServing) }),
    errors: [],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/me/servings',
    body: ServingInput,
    answer: z.object({ serving: MyServing }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unit_mismatch', 'too_many'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/me/servings/[id]',
    params: ById,
    answer: Done,
    errors: ['not_found'],
  }),
}
