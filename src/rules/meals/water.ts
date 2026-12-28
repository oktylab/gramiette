import type { LightEntry } from '@/domain/entries'
import type { NutrientMap } from '@/domain/nutrients'
import { plainText } from '@/domain/plainText'
import { isVolumeUnit, MASS_UNITS, VOLUME_UNITS } from '@/domain/units'

// Where the drinks of a day are kept, beside the meals. Entries store it.
export const DRINKS_SLOT = 'drinks'

// In kcal per ml. Whole milk has about 0.65; oil, cream and syrup have more than this.
const THICKEST_DRINK = 1.5

// In small letters without accents.
const DRINK_NAMES = {
  any: ['drinks?', 'beverages?', 'juice', 'nectar', 'soda', 'lemonade', 'smoothie', 'shake', 'kombucha', 'isotonic'],
  hot: ['tea', 'infusion', 'coffee', 'cafe', 'espresso', 'cappuccino', 'latte'],
  plain: ['water', 'eau', 'milk', 'lait'],
  // "the" alone is a word of half the English names
  french: ['boissons?', 'jus', 'limonade', 'tisane', 'the (glace|vert|noir)'],
  sold: ['cola', 'coke', 'energy', 'monster', 'red bull', 'rivella', 'sprite', 'fanta', 'pepsi'],
}
const NAMES_A_DRINK = new RegExp(`\\b(${Object.values(DRINK_NAMES).flat().join('|')})\\b`)

// "500 ml", "33cl", "12 fl. oz"
const SAYS_A_VOLUME = /\d\s*([mcd]?l|fl\.?\s*oz)\b/i

type Amount = Pick<LightEntry, 'amount' | 'unit' | 'equivalentQuantity'> & { equivalentUnit: string | null }

interface Logged extends Amount {
  mealSlot: string
  name: string
  nutrients: NutrientMap
  /** what its portions are called, in one text; else the snapshot is asked */
  servingLabels?: string
  snapshot?: { servings: { label: string }[] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Typed in a unit of volume, or a serving that stands for one.
export function volumeMl({ amount, unit, equivalentQuantity, equivalentUnit }: Amount): number {
  if (isVolumeUnit(unit)) return VOLUME_UNITS[unit] * amount
  return (equivalentUnit === 'ml' && equivalentQuantity) || 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What an entry adds to the water of the day, wherever it was logged: the can that was scanned with lunch counts like the
// glass under Drinks. A drink the catalogue only knows by weight counts a gram as a millilitre.
export function waterMl(entry: Logged): number {
  const { nutrients, mealSlot } = entry
  if (nutrients.alcohol) return 0
  const ml = volumeMl(entry) || (isDrink(entry) ? weightG(entry) : 0)
  const isThick = (nutrients.energy ?? 0) > ml * THICKEST_DRINK
  // under Drinks the person says that it is one
  return isThick && mealSlot !== DRINKS_SLOT ? 0 : ml
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function weightG({ amount, unit, equivalentQuantity, equivalentUnit }: Amount): number {
  if (equivalentUnit === 'g' && equivalentQuantity) return equivalentQuantity
  return unit === 'g' || unit === 'kg' ? MASS_UNITS[unit] * amount : 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All drinks of the USDA and many scanned ones are per 100 g. The name tells them, or a portion of "500 ml".
function isDrink({ name, servingLabels, snapshot }: Logged): boolean {
  const portions = servingLabels ?? snapshot?.servings.map(({ label }) => label).join(' ') ?? ''
  return NAMES_A_DRINK.test(plainText(name)) || SAYS_A_VOLUME.test(portions)
}
