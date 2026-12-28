import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { DECISIONS } from '@/domain/energy'
import { CalendarDay, Today } from './common'
import { MacroTargets } from './macroTargets'

export const CheckIn = z.object({
  id: z.guid(),
  userId: z.guid(),
  date: CalendarDay,
  goalId: z.guid().nullable(),
  modelVersion: z.number(),
  expenditure: z.number(),
  expenditureSd: z.number(),
  tissueKg: z.number().nullable(),
  waterKg: z.number().nullable(),
  kgPerWeek: z.number().nullable(),
  /** one that a later version dropped stays as it was */
  verdict: z.string(),
  previous: MacroTargets,
  proposed: MacroTargets,
  /** the targets from that day on, null when nothing was decided */
  applied: MacroTargets.nullable(),
  basis: z.record(z.string(), z.unknown()),
  status: z.enum(DECISIONS),
  createdAt: z.iso.datetime(),
})
export type CheckIn = z.infer<typeof CheckIn>

const upTo = (most: number): z.ZodNumber => z.number().min(0).max(most)

export const CheckInInput = z.object({
  /** take what is proposed, take one's own numbers, or change nothing */
  action: z.enum(['accept', 'edit', 'skip']),
  /** one's own numbers */
  targets: z
    .object({
      energy: z.number().min(500).max(10_000),
      protein: upTo(1000),
      carbohydrate: upTo(2000),
      fat: upTo(1000),
    })
    .optional(),
})
export type CheckInInput = z.infer<typeof CheckInInput>

export const checkIns = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/checkin',
    answer: z.object({ history: z.array(CheckIn) }),
    errors: [],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/checkin',
    query: Today,
    body: CheckInInput,
    answer: z.object({ checkIn: CheckIn }),
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_ready', 'targets_required', 'already_checked_in'],
  }),
}
