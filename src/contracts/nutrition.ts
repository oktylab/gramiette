import { z } from 'zod'
import { NUTRIENT_CODES, NUTRIENT_FLAGS } from '@/domain/nutrients'

const NutrientCode = z.enum(NUTRIENT_CODES)

export const NutrientMap = z.partialRecord(NutrientCode, z.number())
export const NutrientFlags = z.partialRecord(NutrientCode, z.enum(NUTRIENT_FLAGS))

export const Totals = z.object({
  totals: NutrientMap,
  flags: NutrientFlags,
  /** how many of the things added up do not know this nutrient */
  missing: z.partialRecord(NutrientCode, z.number()),
  count: z.number(),
})
