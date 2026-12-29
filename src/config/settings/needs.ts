import { z } from 'zod'
import { DRI_CODES, type NutrientCode } from '@/domain/nutrients'
import type { OwnTargets } from '@/domain/targets'
import { whole } from './checks'
import { own, type Specs } from './define'
import { ENERGY, energyConfigSchema, type EnergySettings } from './energy'
import { MOST_KCAL_OFF } from './weekdayKcal'

// a day
const grams = z.number().min(0).max(2000)

// How much a person needs, and how that is worked out.
export const NEEDS = {
  /** the daily numbers a person typed, in g and ml: a check-in works out the others around them */
  ownTargets: own<OwnTargets>({
    default: {},
    check: z
      .strictObject({ protein: grams, carbohydrate: grams, fat: grams, water: z.number().min(0).max(10_000) })
      .partial(),
  }),
  /** kcal over the target or, below 0, under it, Sunday first; null: every day is the same */
  weekdayKcal: own<number[] | null>({
    default: null,
    check: z.array(whole(-MOST_KCAL_OFF, MOST_KCAL_OFF)).length(7).nullable(),
  }),
  /** the formulas and their numbers: only what differs from the default */
  energyModel: own<Partial<EnergySettings>>({
    default: {},
    check: energyConfigSchema,
    repair: (stored) => ENERGY.changed(ENERGY.resolve(stored)),
  }),
  nutrientSystem: { kind: 'choice', options: ['efsa', 'dri'], default: 'efsa' },
  /** a reference of one's own for a vitamin or a mineral, such as the iron a doctor asks for */
  nutrientRefs: own<Partial<Record<NutrientCode, number>>>({
    default: {},
    check: z.partialRecord(z.enum(DRI_CODES), z.number().positive().max(100_000)),
  }),
} as const satisfies Specs
