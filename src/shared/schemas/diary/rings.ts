import { z } from 'zod'
import { endpoint } from '@/shared/core/endpoint'
import { RING_METRICS } from '@/shared/enums/nutrients'
import { DayRange, CalendarDay } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const RingDay = z.object({
  date: CalendarDay,
  logged: z.boolean(),
  values: z.partialRecord(z.enum(RING_METRICS), z.number()),
  targets: z.partialRecord(z.enum(RING_METRICS), z.number()),
  partial: z.array(z.enum(RING_METRICS)),
})

export type RingDay = z.infer<typeof RingDay>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rings = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/rings',
    query: DayRange,
    queryRefusal: 'invalid_range',
    answer: z.object({ items: z.array(RingDay) }),
    errors: ['invalid_range'],
  }),
}
