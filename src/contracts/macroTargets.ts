import { z } from 'zod'

// What a person aims for in a day. What is not there was never set.
export const MacroTargets = z.object({
  /** kcal */
  energy: z.number().optional(),
  /** g, like the ones after it */
  protein: z.number().optional(),
  carbohydrate: z.number().optional(),
  fat: z.number().optional(),
  fibre: z.number().optional(),
  sugars: z.number().optional(),
  saturatedFat: z.number().optional(),
  /** mg */
  sodium: z.number().optional(),
  /** ml to drink */
  water: z.number().optional(),
})
