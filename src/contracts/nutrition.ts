import { z } from 'zod'
import { NutrientFlags, NutrientMap } from '@/domain/nutrients'

export const Totals = z.object({
  totals: NutrientMap,
  flags: NutrientFlags,
  missing: NutrientMap,
  count: z.number(),
})

export type Totals = z.infer<typeof Totals>
