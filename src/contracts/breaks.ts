import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { CalendarDay, Today } from './common'

export const Break = z.object({ from: CalendarDay, until: CalendarDay })
export type Break = z.infer<typeof Break>

const answer = z.object({ break: Break.nullable() })

export const breaks = {
  start: endpoint({
    method: 'POST',
    path: '/api/v1/energy/break',
    query: Today,
    body: z.object({ days: z.number().int().min(1).max(28) }),
    answer,
    status: 201,
    errors: ['invalid_json', 'invalid_input', 'not_ready', 'break_running'],
  }),
  end: endpoint({ method: 'DELETE', path: '/api/v1/energy/break', query: Today, answer, errors: [] }),
}
