import { z } from 'zod'
import { READING_RANGE } from '@/config/body'
import { endpoint } from '@/core/endpoint'
import { BODY_KINDS, READING_SOURCES } from '@/domain/body'
import { ById, CalendarDay, DayRange, Done } from './common'
import { named, text } from './typed'

const MOST_READINGS = 5000

// Off the scale or the tape: one of a kind on a day.
export const Reading = z.object({
  id: z.guid(),
  date: CalendarDay,
  kind: z.enum(BODY_KINDS),
  /** kg for the weight, percent for body fat, else cm */
  value: z.number(),
  note: z.string().nullable(),
  source: z.enum(READING_SOURCES),
  sourceApp: z.string().nullable(),
})
export type Reading = z.infer<typeof Reading>

export const ReadingInput = z
  .object({
    date: CalendarDay,
    kind: z.enum(BODY_KINDS),
    value: z.number(),
    note: text(200).nullish(),
    /** undo of a deleted reading sends what it was; without these it is typed */
    source: z.enum(READING_SOURCES).default('typed'),
    sourceApp: named(80).nullish(),
  })
  .refine(({ kind, value }) => value >= READING_RANGE[kind].least && value <= READING_RANGE[kind].most, {
    message: 'Nobody measures that',
    path: ['value'],
  })
export type ReadingInput = z.infer<typeof ReadingInput>

const ClockTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
  .refine((time) => z.iso.date().safeParse(time.slice(0, 10)).success, 'Not a date')

const FromScale = z.object({
  /** where the scale stood, so without a time zone */
  at: ClockTime,
  value: z.number(),
  /** the app that put it into Health Connect, by its name */
  app: named(80),
})

export const ScaleReadings = z
  .object({
    weight: z.array(FromScale).max(MOST_READINGS).default([]),
    bodyFat: z.array(FromScale).max(MOST_READINGS).default([]),
  })
  .strict()
export type ScaleReadings = z.infer<typeof ScaleReadings>

// On how many days something is new or different.
export const ChangedDays = z.object({ weight: z.number(), bodyFat: z.number() })
export type ChangedDays = z.infer<typeof ChangedDays>

export const readings = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/readings',
    /** without a kind, all of them */
    query: DayRange.safeExtend({ kind: z.enum(BODY_KINDS).optional() }),
    queryRefusal: 'invalid_range',
    answer: z.object({ items: z.array(Reading) }),
    errors: ['invalid_range'],
  }),
  save: endpoint({
    method: 'POST',
    path: '/api/v1/readings',
    body: ReadingInput,
    answer: z.object({ item: Reading }),
    status: 201,
    errors: ['invalid_json', 'invalid_input'],
  }),
  remove: endpoint({
    method: 'DELETE',
    path: '/api/v1/readings/[id]',
    params: ById('reading'),
    answer: Done,
    errors: ['not_found'],
  }),
  /** what a scale put into Health Connect */
  saveFromScale: endpoint({
    method: 'POST',
    path: '/api/v1/readings/scale',
    body: ScaleReadings,
    answer: z.object({ changed: ChangedDays }),
    errors: ['invalid_json', 'invalid_input'],
  }),
}
