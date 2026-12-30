import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { CalendarDay } from '@/domain/days'
import { RING_METRICS } from '@/domain/rings'
import { DayRange } from './fields'

const Metric = z.enum(RING_METRICS)

const Amounts = z.partialRecord(Metric, z.number())

export const RingDay = z.object({
  date: CalendarDay,
  logged: z.boolean(),
  values: Amounts,
  targets: Amounts,
  partial: z.array(Metric),
})

export type RingDay = z.infer<typeof RingDay>

export const rings = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/analytics/rings',
    query: DayRange,
    queryRefusal: 'invalid_range',
    answer: z.object({ days: z.array(RingDay) }),
    errors: ['invalid_range'],
  }),
}
