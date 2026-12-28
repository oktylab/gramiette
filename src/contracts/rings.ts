import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { RING_METRICS } from '@/domain/rings'
import { CalendarDay, DayRange } from './common'

const Metric = z.enum(RING_METRICS)
const Amounts = z.partialRecord(Metric, z.number())

export const RingDay = z.object({
  date: CalendarDay,
  logged: z.boolean(),
  /** food and the supplements that count towards totals; what is not there is unknown. Of supplements the doses taken */
  values: Amounts,
  /** what counted on that day; of supplements the doses due */
  targets: Amounts,
  /** the values that are at least this much, because some food does not state them */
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
