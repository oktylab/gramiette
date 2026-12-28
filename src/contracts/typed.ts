import { z } from 'zod'
import { BASIS_UNITS, MEASURED_UNITS } from '@/domain/units'

export const BasisUnit = z.enum(BASIS_UNITS)
export const MeasuredUnit = z.enum(MEASURED_UNITS)

// What the app sends, as it is.
export const text = (most: number): z.ZodString => z.string().max(most)

export const word = (most: number): z.ZodString => text(most).min(1)

// What somebody typed: the spaces around it say nothing.
export const typed = (most: number): z.ZodString => z.string().trim().max(most)

export const named = (most: number): z.ZodString => typed(most).min(1)

export const above0 = (most: number): z.ZodNumber => z.number().positive().max(most)

// The id of a meal in the settings.
export const MealSlot = word(32)

// A search in a list that comes in pages.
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
