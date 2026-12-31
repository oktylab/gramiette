import type { OwnTargets } from '@/shared/schemas/energy/targets'
import { z } from 'zod'
import { DRI_CODES, type NutrientCode } from '@/shared/enums/nutrients'
import { own, type Specs } from '@/shared/utils/defineSettings'
import { ENERGY, type EnergySettings } from './energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MOST_KCAL_OFF = 1500

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const NEEDS = {
  ownTargets: own<OwnTargets>({
    default: {},
    check: z.strictObject({
      protein: z.number().min(0).max(2000).exactOptional(),
      carbohydrate: z.number().min(0).max(2000).exactOptional(),
      fat: z.number().min(0).max(2000).exactOptional(),
      water: z.number().min(0).max(10_000).exactOptional(),
    }),
  }),
  weekdayKcal: own<number[] | null>({
    default: null,
    check: z.array(z.int().min(-MOST_KCAL_OFF).max(MOST_KCAL_OFF)).length(7).nullable(),
  }),
  energyModel: own<Partial<EnergySettings>>({
    default: {},
    check: ENERGY.schema,
    repair: (stored) => ENERGY.changed(ENERGY.resolve(stored)),
  }),
  nutrientSystem: { kind: 'choice', options: ['efsa', 'dri'], default: 'efsa' },
  nutrientRefs: own<Partial<Record<NutrientCode, number>>>({
    default: {},
    check: z.partialRecord(z.enum(DRI_CODES), z.number().positive().max(100_000)),
  }),
} as const satisfies Specs
