import { z } from 'zod'

export const clock = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)

export const mealId = z.string().regex(/^[a-z\d_-]{1,32}$/)

export const whole = (min: number, max: number): z.ZodInt => z.int().min(min).max(max)

export const listOf = (most: number, letters: number): z.ZodArray<z.ZodString> =>
  z.array(z.string().max(letters)).max(most)

export const switched = <T extends z.ZodRawShape>(
  more: T,
): z.ZodObject<T & { enabled: z.ZodBoolean }, z.core.$strict> => z.strictObject({ enabled: z.boolean(), ...more })

export const known = <T>(list: unknown, ids: readonly T[]): T[] =>
  Array.isArray(list) ? [...new Set(list.flatMap((given) => ids.filter((id) => id === given)))] : []
