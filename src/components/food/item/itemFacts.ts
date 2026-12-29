import type { Portion } from '@/domain/food'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import type { T } from '@/i18n'
import { amountText } from '@/page/format/amountText'
import { foodName } from '@/page/format/foodName'
import { portionFor } from '@/rules/foods/portionFor'
import { nutrientsFor } from '@/rules/nutrients/nutrientsFor'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import type { Item, ListedFood } from './items'
import { sheetFoodFromFood } from './sheetFood'
import type { OwnPortions } from './OwnPortions'

export interface ItemFacts {
  name: string
  /** brand and amount, or how much is in it */
  sub: string
  /** for that amount; undefined when the source does not say */
  kcal: number | undefined
  /** something in it does not say its calories */
  isLeast: boolean
  protein: number | undefined
  /** nobody ever logged it: a typical portion, not theirs */
  guess: boolean
  portion: Portion | null
  /** what a food was counted with, own portions included */
  basis?: NutritionBasis
}

interface Reader {
  t: T
  num: (value: number) => string
  locale: string
  imperial: boolean
  last?: Portion | null
  own?: OwnPortions
}

export const foodCount = (n: number, t: T): string => t(n === 1 ? 'food.oneFood' : 'food.nFoods', { n })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function itemFacts(item: Item, reader: Reader): ItemFacts {
  if (item.kind === 'food') return foodFacts(item.food, reader)
  const { t } = reader
  const { name, nutrition, split, ingredients } = item.recipe
  return {
    name,
    sub: split ? foodCount(ingredients.length, t) : `1 ${t('food.portion')}`,
    ...energyOf(nutrition.perServing, nutrition.flags),
    guess: false,
    portion: { amount: 1, unit: 'serving:portion' },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function foodFacts(food: ListedFood, reader: Reader): ItemFacts {
  const { own, imperial, locale } = reader
  const plain = sheetFoodFromFood(food).basis
  const basis = own?.join(food.id, plain) ?? plain
  const known = reader.last ?? food.last
  const last = own ? own.still(known) : known
  const portion = portionFor(basis, last, imperial)
  const amount = amountText(portion, basis, reader)
  return {
    name: foodName(food, locale),
    sub: food.brand ? `${food.brand}, ${amount}` : amount,
    ...energyOf(nutrientsIn(basis, portion), basis.flags),
    guess: !last,
    portion,
    basis,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function energyOf(
  { energy, protein }: NutrientMap,
  flags: NutrientFlags = {},
): Pick<ItemFacts, 'kcal' | 'protein' | 'isLeast'> {
  return { kcal: energy, protein, isLeast: flags.energy === 'partial' }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nutrientsIn(basis: NutritionBasis, portion: Portion): NutrientMap {
  try {
    return nutrientsFor(basis, portion).nutrients
  } catch {
    // One's own portion has not loaded yet: the amount shows, the energy stays open.
    return {}
  }
}
