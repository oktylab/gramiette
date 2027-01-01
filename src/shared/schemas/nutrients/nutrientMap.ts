import { z } from 'zod'
import { NUTRIENT_CODES, NUTRIENT_FLAGS } from '@/shared/enums/nutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const NutrientMap = z.partialRecord(z.enum(NUTRIENT_CODES), z.number())

export type NutrientMap = z.infer<typeof NutrientMap>

export const NutrientFlags = z.partialRecord(z.enum(NUTRIENT_CODES), z.enum(NUTRIENT_FLAGS))

export type NutrientFlags = z.infer<typeof NutrientFlags>

export const NutrientValues = z.object({ nutrients: NutrientMap, flags: NutrientFlags })

export type NutrientValues = z.infer<typeof NutrientValues>
