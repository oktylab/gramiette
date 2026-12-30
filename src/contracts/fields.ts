import { z } from 'zod'
import { CalendarDay, daysBetween, phoneToday } from '@/domain/days'

const MOST_DAYS = 731

export const ById = (what: string): z.ZodObject<{ id: z.ZodGUID }> => z.object({ id: z.guid(`${what} not found`) })

export const DayRange = z
  .object({ from: CalendarDay, to: CalendarDay })
  .refine((range) => range.from <= range.to, 'from must be before to')
  .refine((range) => daysBetween(range.from, range.to) <= MOST_DAYS, 'Range is limited to two years')

export const Today = z.object({
  date: z
    .string()
    .optional()
    .transform((date) => phoneToday(date)),
})

export const Done = z.object({ ok: z.literal(true) })

export const DONE: z.infer<typeof Done> = { ok: true }

export const text = (most: number): z.ZodString => z.string().max(most)

export const word = (most: number): z.ZodString => text(most).min(1)

export const typed = (most: number): z.ZodString => z.string().trim().max(most)

export const named = (most: number): z.ZodString => typed(most).min(1)

export const above0 = (most: number): z.ZodNumber => z.number().positive().max(most)

export const MealSlot = word(32)

export const pagesOf = (
  mostPages: number,
): {
  q: z.ZodDefault<z.ZodString>
  page: z.ZodDefault<z.ZodCoercedNumber>
  pageSize: z.ZodDefault<z.ZodCoercedNumber>
} => {
  const count = (most: number): z.ZodCoercedNumber => z.coerce.number().int().min(1).max(most)
  return { q: typed(120).default(''), page: count(mostPages).default(1), pageSize: count(50).default(20) }
}
