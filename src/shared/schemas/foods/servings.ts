import { z } from 'zod'
import { LETTERS } from '@/shared/config/foods/limits'
import { endpoint } from '@/shared/core/endpoint'
import { MEASURED_UNITS } from '@/shared/enums/units'
import { Done } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MyServing = z.object({
  id: z.string().startsWith('u-'),
  foodId: z.guid(),
  label: z.string(),
  quantity: z.number(),
  unit: z.enum(MEASURED_UNITS),
})

export type MyServing = z.infer<typeof MyServing>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ServingInput = z.object({
  foodId: z.uuid(),
  label: z.string().trim().max(LETTERS.portion).min(1),
  quantity: z.number().positive().max(10_000),
  unit: z.enum(MEASURED_UNITS),
})

export type ServingInput = z.infer<typeof ServingInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const servings = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/servings',
    answer: z.object({ items: z.array(MyServing) }),
    errors: [],
  }),
  add: endpoint({
    method: 'POST',
    path: '/api/v1/servings',
    body: ServingInput,
    answer: z.object({ item: MyServing }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'unit_mismatch', 'too_many'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/servings/[id]',
    params: z.object({
      id: z
        .string()
        .transform((id) => id.replace(/^u-/, ''))
        .pipe(z.guid('Portion not found')),
    }),
    answer: Done,
    errors: ['not_found'],
  }),
}
