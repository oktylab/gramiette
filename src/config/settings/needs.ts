import { z } from 'zod'
import { DRI_CODES, type NutrientCode } from '@/domain/nutrients'
import type { OwnTargets } from '@/domain/targets'
import { whole } from './checks'
import { own, type Specs } from './define'
import { ENERGY, energyConfigSchema, type EnergySettings } from './energy'

const grams = z.number().min(0).max(2000)

export const MOST_KCAL_OFF = 1500

export const NEEDS = {
  ownTargets: own<OwnTargets>({
    default: {},
    check: z
      .strictObject({ protein: grams, carbohydrate: grams, fat: grams, water: z.number().min(0).max(10_000) })
      .partial(),
  }),
  weekdayKcal: own<number[] | null>({
    default: null,
    check: z.array(whole(-MOST_KCAL_OFF, MOST_KCAL_OFF)).length(7).nullable(),
  }),
  energyModel: own<Partial<EnergySettings>>({
    default: {},
    check: energyConfigSchema,
    repair: (stored) => ENERGY.changed(ENERGY.resolve(stored)),
  }),
  nutrientSystem: { kind: 'choice', options: ['efsa', 'dri'], default: 'efsa' },
  nutrientRefs: own<Partial<Record<NutrientCode, number>>>({
    default: {},
    check: z.partialRecord(z.enum(DRI_CODES), z.number().positive().max(100_000)),
  }),
} as const satisfies Specs
