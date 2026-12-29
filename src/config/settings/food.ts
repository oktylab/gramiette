import { z } from 'zod'
import { FOOD_SOURCE_IDS, type FoodSourceId } from '@/config/foodSources'
import { ALLERGENS } from '@/domain/allergens'
import { offCountryTag } from '@/domain/countries'
import { own, type Specs } from './define'

export const ORDERS = ['meal', 'latest', 'often'] as const
export type Order = (typeof ORDERS)[number]

interface Adding {
  /** which foods come first: those of this meal, the latest, or the most frequent */
  order: Order
  /** whether the keyboard is up at once */
  keyboard: boolean
}

const FIRST: Adding = { order: 'meal', keyboard: false }
const ownSwitches = z.partialRecord(z.enum(FOOD_SOURCE_IDS), z.boolean())

export const FOOD = {
  add: own<Adding>({
    default: FIRST,
    check: z.strictObject({
      order: z.enum(ORDERS).default(FIRST.order),
      keyboard: z.boolean().default(FIRST.keyboard),
    }),
  }),
  /** the country whose products a search shows first, as its ISO code */
  offCountry: own<string | null>({
    default: null,
    check: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .refine((code) => offCountryTag(code) !== null, 'Unknown country')
      .nullable(),
  }),
  /** what was switched by hand; the other sources are as they come */
  foodSources: own<Partial<Record<FoodSourceId, boolean>>>({ default: {}, check: ownSwitches, repair: switchesOf }),
  /** to be warned about on a food */
  allergens: own<string[]>({
    default: [],
    check: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length),
    repair: (stored) => ALLERGENS.filter((allergen) => Array.isArray(stored) && stored.includes(allergen)),
  }),
} as const satisfies Specs

// A source that is not known here goes, and the switches of the others stay.
function switchesOf(stored: unknown): Partial<Record<FoodSourceId, boolean>> {
  const given = z.record(z.string(), z.unknown()).catch({}).parse(stored)
  const isSwitch = (id: FoodSourceId): boolean => typeof given[id] === 'boolean'
  return ownSwitches.parse(Object.fromEntries(FOOD_SOURCE_IDS.filter(isSwitch).map((id) => [id, given[id]])))
}
