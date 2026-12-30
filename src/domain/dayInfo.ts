import { z } from 'zod'

export const DAY_STATUSES = ['complete', 'partial', 'fast'] as const

export type DayStatus = (typeof DAY_STATUSES)[number]

export const DAY_TAGS = [
  'salty',
  'alcohol',
  'travel',
  'sick',
  'period',
  'hardTraining',
  'poorSleep',
  'constipated',
  'lifeChange',
] as const

export type DayTag = (typeof DAY_TAGS)[number]

export const DayInfo = z.object({
  status: z.enum(DAY_STATUSES).nullable(),
  tags: z.array(z.enum(DAY_TAGS)),
  note: z.string().nullable(),
})

export type DayInfo = z.infer<typeof DayInfo>
