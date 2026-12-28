import { z } from 'zod'
import { endpoint } from '@/core/endpoint'
import { named } from './typed'

const MOST_READINGS = 5000

const ClockTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
  .refine((time) => z.iso.date().safeParse(time.slice(0, 10)).success, 'Not a date')

const Reading = z.object({
  /** where the scale stood, so without a time zone */
  at: ClockTime,
  value: z.number(),
  /** the app that put it into Health Connect, by its name */
  app: named(80),
})

export const HealthReadings = z
  .object({
    weight: z.array(Reading).max(MOST_READINGS).default([]),
    bodyFat: z.array(Reading).max(MOST_READINGS).default([]),
  })
  .strict()
export type HealthReadings = z.infer<typeof HealthReadings>

// On how many days something is new or different.
export const ChangedDays = z.object({ weight: z.number(), bodyFat: z.number() })
export type ChangedDays = z.infer<typeof ChangedDays>

export const healthReadings = {
  save: endpoint({
    method: 'POST',
    path: '/api/v1/body-weights/health',
    body: HealthReadings,
    answer: z.object({ changed: ChangedDays }),
    errors: ['invalid_json', 'invalid_input'],
  }),
}
