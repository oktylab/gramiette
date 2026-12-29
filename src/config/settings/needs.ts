import { z } from 'zod'
import { DRI_CODES, type NutrientCode } from '@/domain/nutrients'
import { switched, whole } from './checks'
import { DAY_KINDS, type DaySchedule, type DaySwaps, DEFAULT_SCHEDULE, EXTRA_KCAL, MOST_KCAL_OFF } from './dayTargets'
import { own, type Specs } from './define'
import { ENERGY, energyConfigSchema, type EnergySettings } from './energy'

// How much a person needs, and how that is worked out.
export const NEEDS = {
  /** more food on training days and less on rest days, the same in a week */
  dayTargets: own<DaySchedule>({
    default: DEFAULT_SCHEDULE,
    check: switched({
      source: z.enum(['weekdays', 'custom']),
      weekdays: z
        .array(whole(0, 6))
        .max(7)
        .transform((days) => [...new Set(days)]),
      extraKcal: whole(EXTRA_KCAL.least, EXTRA_KCAL.most),
      perDay: z.array(whole(-MOST_KCAL_OFF, MOST_KCAL_OFF)).length(7).optional(),
    }),
  }),
  /** single days made training or rest by hand, whatever the schedule says */
  daySwaps: own<DaySwaps>({ default: {}, check: z.record(z.iso.date(), z.enum(DAY_KINDS)) }),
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
