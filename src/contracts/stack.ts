import { z } from 'zod'
import { MOST_DOSE_SERVINGS } from '@/config/amounts'
import { endpoint } from '@/core/endpoint'
import { ById, CalendarDay, Done } from './common'
import { ClockTime, StackLine } from './stackLine'
import { Supplement } from './supplements'
import { above0, text } from './typed'

export const StackItem = z.object({
  ...StackLine.shape,
  supplement: Supplement,
  /** of the day that was asked for */
  today: z.object({
    doses: z.array(z.object({ time: z.string(), servings: z.number(), taken: z.boolean() })),
    intakeCount: z.number(),
  }),
})
export type StackItem = z.infer<typeof StackItem>

const Weekday = z.number().int().min(0).max(6)

const Choices = z.object({
  schedule: z
    .object({ times: z.array(ClockTime).max(6), days: z.array(Weekday).max(7), servings: above0(MOST_DOSE_SERVINGS) })
    .nullish(),
  notes: text(500).nullish(),
  favourite: z.boolean(),
  countsTowardTotals: z.boolean(),
})

export const StackInput = z.object({
  supplementId: z.uuid(),
  ...Choices.shape,
  favourite: Choices.shape.favourite.default(false),
  countsTowardTotals: Choices.shape.countsTowardTotals.default(true),
})
export type StackInput = z.infer<typeof StackInput>

// What is not sent stays, so nothing here has a default.
export const StackChange = Choices.extend({ active: z.boolean() }).partial()
export type StackChange = z.infer<typeof StackChange>

const OneLine = z.object({ item: StackLine })

export const stack = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/stack',
    // required, because the engine knows only UTC and would take yesterday for today around midnight
    query: z.object({ date: CalendarDay }),
    answer: z.object({ items: z.array(StackItem) }),
    errors: ['invalid_input'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/stack',
    body: StackInput,
    answer: OneLine,
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  update: endpoint({
    method: 'PATCH',
    path: '/api/v1/stack/[id]',
    params: ById('stack item'),
    body: StackChange,
    answer: OneLine,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/stack/[id]',
    params: ById('stack item'),
    answer: Done,
    errors: ['not_found'],
  }),
  // Undo of remove, with its days and its past. Nothing happens when it is there already.
  restore: endpoint({
    method: 'POST',
    path: '/api/v1/stack/restore',
    body: z.object({ ...StackLine.shape, id: z.uuid() }),
    answer: Done,
    errors: ['invalid_json', 'invalid_input', 'not_found'],
  }),
}
