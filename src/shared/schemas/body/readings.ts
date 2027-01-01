import { z } from 'zod'
import { READING_RANGE } from '@/shared/config/body/body'
import { endpoint } from '@/shared/core/endpoint'
import { BODY_KINDS, READING_SOURCES } from '@/shared/enums/body'
import { CalendarDay, DayRange, Done } from '@/shared/schemas/profile/fields'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const Reading = z.object({
  id: z.guid(),
  date: CalendarDay,
  kind: z.enum(BODY_KINDS),
  value: z.number(),
  note: z.string().nullable(),
  source: z.enum(READING_SOURCES),
  sourceApp: z.string().nullable(),
})

export type Reading = z.infer<typeof Reading>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ReadingInput = z
  .object({
    date: CalendarDay,
    kind: z.enum(BODY_KINDS),
    value: z.number(),
    note: z.string().max(200).nullish(),
    source: z.enum(READING_SOURCES).default('typed'),
    sourceApp: z.string().trim().max(80).min(1).nullish(),
  })
  .refine(({ kind, value }) => value >= READING_RANGE[kind].least && value <= READING_RANGE[kind].most, {
    message: 'Nobody measures that',
    path: ['value'],
  })

export type ReadingInput = z.infer<typeof ReadingInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ClockTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
  .refine((time) => z.iso.date().safeParse(time.slice(0, 10)).success, 'Not a date')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ScaleReading = z.object({
  at: ClockTime,
  value: z.number(),
  app: z.string().trim().max(80).min(1),
})

export type ScaleReading = z.infer<typeof ScaleReading>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ScaleReadingsInput = z
  .object({
    weight: z.array(ScaleReading).max(5000).default([]),
    bodyFat: z.array(ScaleReading).max(5000).default([]),
  })
  .strict()

export type ScaleReadingsInput = z.infer<typeof ScaleReadingsInput>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ChangedDays = z.object({ weight: z.number(), bodyFat: z.number() })

export type ChangedDays = z.infer<typeof ChangedDays>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const readings = {
  list: endpoint({
    method: 'GET',
    path: '/api/v1/readings',
    query: DayRange.safeExtend({ kind: z.enum(BODY_KINDS).optional() }),
    queryRefusal: 'invalid_range',
    answer: z.object({ items: z.array(Reading) }),
    errors: ['invalid_range'],
  }),
  add: endpoint({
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
    params: z.object({ id: z.guid('reading not found') }),
    answer: Done,
    errors: ['not_found'],
  }),
  import: endpoint({
    method: 'POST',
    path: '/api/v1/readings/import',
    body: ScaleReadingsInput,
    answer: ChangedDays,
    errors: ['invalid_json', 'invalid_input'],
  }),
}
