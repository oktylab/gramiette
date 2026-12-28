import { z } from 'zod'
import { BODY_FAT_PERCENT, LONGEST_MEASUREMENT_CM } from '@/config/body'
import { endpoint } from '@/core/endpoint'
import { MEASURE_KINDS, READING_SOURCES } from '@/domain/body'
import { ById, CalendarDay, DayRange, Done } from './common'
import { ReadingOrigin } from './readingOrigin'

export const Measurement = z.object({
  id: z.guid(),
  date: CalendarDay,
  kind: z.enum(MEASURE_KINDS),
  /** cm, and percent for body fat */
  value: z.number(),
  source: z.enum(READING_SOURCES),
  sourceApp: z.string().nullable(),
})
export type Measurement = z.infer<typeof Measurement>

export const MeasurementInput = z
  .object({
    date: CalendarDay,
    kind: z.enum(MEASURE_KINDS),
    value: z.number().positive().max(LONGEST_MEASUREMENT_CM),
    ...ReadingOrigin.shape,
  })
  .refine(({ kind, value }) => kind !== 'bodyFat' || value <= BODY_FAT_PERCENT.most, {
    message: 'Body fat is a percentage',
    path: ['value'],
  })
export type MeasurementInput = z.infer<typeof MeasurementInput>

export const measurements = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/measurements',
    query: DayRange,
    queryRefusal: 'invalid_range',
    answer: z.object({ items: z.array(Measurement) }),
    errors: ['invalid_range'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/measurements',
    body: MeasurementInput,
    answer: z.object({ item: Measurement }),
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/measurements/[id]',
    params: ById('measurement'),
    answer: Done,
    errors: ['not_found'],
  }),
}
