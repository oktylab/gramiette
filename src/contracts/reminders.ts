import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { REMINDER_KINDS } from '@/domain/reminders'

export const PlannedReminder = z.object({
  at: z.iso.datetime(),
  kind: z.enum(REMINDER_KINDS),
  title: z.string(),
  body: z.string(),
})

export type PlannedReminder = z.infer<typeof PlannedReminder>

export const reminders = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/reminders',
    answer: z.object({ items: z.array(PlannedReminder) }),
    errors: [],
  }),
}
