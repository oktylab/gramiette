import { z } from 'zod'
import { FOOD_SOURCE_IDS, type FoodSourceId } from '@/config/foodSources'
import { ALLERGENS } from '@/domain/allergens'
import { offCountryTag } from '@/domain/countries'
import { own, type Specs } from './define'

const ownSwitches = z.partialRecord(z.enum(FOOD_SOURCE_IDS), z.boolean())

export const FOOD = {
  offCountry: own<string | null>({
    default: null,
    check: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .refine((code) => offCountryTag(code) !== null, 'Unknown country')
      .nullable(),
  }),
  foodSources: own<Partial<Record<FoodSourceId, boolean>>>({ default: {}, check: ownSwitches, repair: switchesOf }),
  allergens: own<string[]>({
    default: [],
    check: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length),
    repair: (stored) => ALLERGENS.filter((allergen) => Array.isArray(stored) && stored.includes(allergen)),
  }),
} as const satisfies Specs

function switchesOf(stored: unknown): Partial<Record<FoodSourceId, boolean>> {
  const given = z.record(z.string(), z.unknown()).catch({}).parse(stored)
  const isSwitch = (id: FoodSourceId): boolean => typeof given[id] === 'boolean'
  return ownSwitches.parse(Object.fromEntries(FOOD_SOURCE_IDS.filter(isSwitch).map((id) => [id, given[id]])))
}
