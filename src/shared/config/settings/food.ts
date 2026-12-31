import { z } from 'zod'
import { FOOD_SOURCE_IDS, type FoodSourceId } from '@/shared/enums/foodSources'
import { ALLERGENS } from '@/shared/enums/allergens'
import { offCountryTag } from '@/shared/utils/countries'
import { own, type Specs } from '@/shared/utils/defineSettings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const SWITCHES = z.partialRecord(z.enum(FOOD_SOURCE_IDS), z.boolean())

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FOOD = {
  offCountry: own<string | null>({
    default: null,
    check: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .refine((code) => offCountryTag(code) !== null, 'Unknown country')
      .nullable(),
  }),
  foodSources: own<Partial<Record<FoodSourceId, boolean>>>({
    default: {},
    check: SWITCHES,
    repair: (stored) => {
      const given = z.record(z.string(), z.unknown()).catch({}).parse(stored)
      const switches = FOOD_SOURCE_IDS.filter((id) => typeof given[id] === 'boolean')
      return SWITCHES.parse(Object.fromEntries(switches.map((id) => [id, given[id]])))
    },
  }),
  allergens: own<string[]>({
    default: [],
    check: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length),
    repair: (stored) => ALLERGENS.filter((allergen) => Array.isArray(stored) && stored.includes(allergen)),
  }),
} as const satisfies Specs
