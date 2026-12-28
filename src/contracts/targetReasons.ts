import { z } from 'zod'
import { FAT_RULES, FIBRE_RULES, PROTEIN_BASES, PROTEIN_RULES, WATER_RULES } from '@/domain/targetReasons'
import { MacroTargets } from './macroTargets'

// What the rules give for the calories of now, and how each number came about. A target that differs was typed by the
// person, or made at another weight or goal.
export const RuledTargets = z.object({
  targets: MacroTargets,
  reasons: z.object({
    weightKg: z.number(),
    protein: z.object({
      by: z.enum(PROTEIN_RULES),
      perKg: z.number(),
      /** what the rate is multiplied with: lean mass, or the weight that counts */
      kg: z.number(),
      basis: z.enum(PROTEIN_BASES),
      trains: z.boolean(),
      extra: z.number(),
    }),
    fat: z.object({ by: z.enum(FAT_RULES), perKg: z.number(), kg: z.number() }),
    fibre: z.object({ by: z.enum(FIBRE_RULES) }),
    /** ml */
    water: z.object({
      by: z.enum(WATER_RULES),
      perKg: z.number(),
      kg: z.number(),
      training: z.number(),
      extra: z.number(),
    }),
  }),
})
export type RuledTargets = z.infer<typeof RuledTargets>
