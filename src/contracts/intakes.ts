import { z } from 'zod'
import { MOST_DOSE_SERVINGS } from '@/config/amounts'
import { endpoint } from '@/core/endpoint'
import { ById, CalendarDay, Done } from './common'
import { NutrientFlags, NutrientMap } from './nutrition'
import { ClockTime } from './stackLine'
import { Label, LabelRow } from './supplements'
import { above0, text } from './typed'

// The label as it was when it was taken.
const SupplementSnapshot = z.object({
  ...Label.pick({
    name: true,
    brand: true,
    category: true,
    barcode: true,
    servingQuantity: true,
    servingUnit: true,
    servingWeightG: true,
    license: true,
  }).shape,
  supplementId: z.guid(),
  source: z.string(),
  ingredients: z.array(LabelRow),
})

export const Intake = z.object({
  id: z.guid(),
  supplementId: z.guid().nullable(),
  snapshot: SupplementSnapshot,
  date: CalendarDay,
  takenAt: z.iso.datetime(),
  /** HH:MM of the plan it fills */
  scheduledTime: z.string().nullable(),
  servings: z.number(),
  notes: z.string().nullable(),
  nutrients: NutrientMap,
  nutrientFlags: NutrientFlags,
  countsTowardTotals: z.boolean(),
  createdAt: z.iso.datetime(),
})
export type Intake = z.infer<typeof Intake>

export const IntakeInput = z.object({
  supplementId: z.uuid(),
  date: CalendarDay,
  /** without one, now */
  takenAt: z.iso.datetime({ offset: true }).optional(),
  scheduledTime: ClockTime.nullish(),
  servings: above0(MOST_DOSE_SERVINGS),
  notes: text(500).nullish(),
  /** without one, as the plan says */
  countsTowardTotals: z.boolean().optional(),
})
export type IntakeInput = z.infer<typeof IntakeInput>

export const intakes = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/intakes',
    query: z.object({ from: CalendarDay, to: CalendarDay }),
    answer: z.object({ items: z.array(Intake) }),
    errors: ['invalid_input'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/intakes',
    body: IntakeInput,
    answer: z.object({ intake: Intake }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found', 'already_taken'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/intakes/[id]',
    params: ById('intake'),
    answer: Done,
    errors: ['not_found'],
  }),
}
