import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import { DECISIONS } from '@/domain/energy'
import { MacroTargets } from '@/domain/targets'
import { Today } from './fields'

export const CheckIn = z.object({
  id: z.guid(),
  date: CalendarDay,
  modelVersion: z.number(),
  expenditure: z.number(),
  expenditureSd: z.number(),
  tissueKg: z.number().nullable(),
  waterKg: z.number().nullable(),
  kgPerWeek: z.number().nullable(),
  verdict: z.string(),
  previous: MacroTargets,
  proposed: MacroTargets,
  applied: MacroTargets.nullable(),
  basis: z.record(z.string(), z.unknown()),
  status: z.enum(DECISIONS),
})

export type CheckIn = z.infer<typeof CheckIn>

export const CheckInInput = z.object({
  action: z.enum(['accept', 'skip']),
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
    errors: ['invalid_json', 'invalid_input', 'not_ready', 'already_checked_in'],
  }),
}
