import { DRINKS_SLOT, type LightEntry } from '@/domain/entries'
import type { NutrientMap } from '@/domain/nutrients'
import { plainText } from '@/domain/text'
import { isVolumeUnit, MASS_UNITS, VOLUME_UNITS } from '@/domain/units'

const THICKEST_DRINK = 1.5

const DRINK_NAMES = {
  any: ['drinks?', 'beverages?', 'juice', 'nectar', 'soda', 'lemonade', 'smoothie', 'shake', 'kombucha', 'isotonic'],
  hot: ['tea', 'infusion', 'coffee', 'cafe', 'espresso', 'cappuccino', 'latte'],
  plain: ['water', 'eau', 'milk', 'lait'],
  french: ['boissons?', 'jus', 'limonade', 'tisane', 'the (glace|vert|noir)'],
  sold: ['cola', 'coke', 'energy', 'monster', 'red bull', 'rivella', 'sprite', 'fanta', 'pepsi'],
}

const NAMES_A_DRINK = new RegExp(`\\b(${Object.values(DRINK_NAMES).flat().join('|')})\\b`)

const SAYS_A_VOLUME = /\d\s*([mcd]?l|fl\.?\s*oz)\b/i

type Amount = Pick<LightEntry, 'amount' | 'unit' | 'equivalentQuantity'> & { equivalentUnit: string | null }

interface Logged extends Amount {
  mealSlot: string
  name: string
  nutrients: NutrientMap
  servingLabels?: string
  snapshot?: { servings: { label: string }[] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function volumeMl({ amount, unit, equivalentQuantity, equivalentUnit }: Amount): number {
  if (isVolumeUnit(unit)) return VOLUME_UNITS[unit] * amount
  return (equivalentUnit === 'ml' && equivalentQuantity) || 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function waterMl(entry: Logged): number {
  const { nutrients, mealSlot } = entry
  if (nutrients.alcohol) return 0
  const ml = volumeMl(entry) || (isDrink(entry) ? weightG(entry) : 0)
  const isThick = (nutrients.energy ?? 0) > ml * THICKEST_DRINK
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
function isDrink({ name, servingLabels, snapshot }: Logged): boolean {
  const portions = servingLabels ?? snapshot?.servings.map(({ label }) => label).join(' ') ?? ''
  return NAMES_A_DRINK.test(plainText(name)) || SAYS_A_VOLUME.test(portions)
}
