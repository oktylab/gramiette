import { z } from 'zod'
import type { NutrientCode } from './nutrients'

export const OWN_TARGETS = ['protein', 'carbohydrate', 'fat', 'water'] as const

export const TARGET_SOURCES = ['manual', 'setup', 'plan', 'checkin', 'break'] as const

export const MacroTargets = z.object({
  energy: z.number().optional(),
  protein: z.number().optional(),
  carbohydrate: z.number().optional(),
  fat: z.number().optional(),
  fibre: z.number().optional(),
  sugars: z.number().optional(),
  saturatedFat: z.number().optional(),
  sodium: z.number().optional(),
  water: z.number().optional(),
})

export const TargetReasons = z.object({
  weightKg: z.number(),
  protein: z.object({
    by: z.enum(['rate', 'least', 'room']),
    perKg: z.number(),
    kg: z.number(),
    basis: z.enum(['lean', 'weight']),
    trains: z.boolean(),
    extra: z.number(),
  }),
  fat: z.object({ by: z.enum(['rate', 'least', 'most', 'room']), perKg: z.number(), kg: z.number() }),
  fibre: z.object({ by: z.enum(['energy', 'least', 'most']) }),
  water: z.object({
    by: z.enum(['weight', 'least']),
    perKg: z.number(),
    kg: z.number(),
    training: z.number(),
    extra: z.number(),
  }),
})

export type MacroTargets = z.infer<typeof MacroTargets>

export type OwnTargets = Pick<MacroTargets, (typeof OWN_TARGETS)[number]>

export type TargetSource = (typeof TARGET_SOURCES)[number]

export type TargetReasons = z.infer<typeof TargetReasons>

type Targets = Readonly<Partial<Record<string, number>>>

export function targetOf(targets: MacroTargets | null, code: NutrientCode): number | undefined {
  const byName: Targets = { ...targets }
  return byName[code === 'saturated_fat' ? 'saturatedFat' : code]
}
