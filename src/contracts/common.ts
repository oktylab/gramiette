import { z } from 'zod'
import { daysBetween } from '@/domain/days'
import { phoneToday } from '@/domain/phoneToday'

const MOST_DAYS = 731

export const CalendarDay = z.iso.date()

// The database refuses text that is no id with an error of its own, so it stops here.
export const ById = (what: string): z.ZodObject<{ id: z.ZodGUID }> => z.object({ id: z.guid(`${what} not found`) })

export const DayRange = z
  .object({ from: CalendarDay, to: CalendarDay })
  .refine((range) => range.from <= range.to, 'from must be before to')
  .refine((range) => daysBetween(range.from, range.to) <= MOST_DAYS, 'Range is limited to two years')

// The phone sends its own day, because the engine only knows UTC. A day that cannot be today counts as not sent.
export const Today = z.object({
  date: z
    .string()
    .optional()
    .transform((date) => phoneToday(date)),
})

export const Done = z.object({ ok: z.literal(true) })
export const DONE: z.infer<typeof Done> = { ok: true }
