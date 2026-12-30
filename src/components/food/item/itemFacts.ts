import type { NutritionBasis, Portion } from '@/domain/food'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import type { T } from '@/i18n'
import { amountText } from '@/page/format/amountText'
import { foodName } from '@/page/format/foodName'
import { portionFor } from '@/rules/foods/portions'
import { tryNutrients } from '@/rules/nutrients/amounts'
import { foodCount, type Item, type ListedFood } from './item'
import type { OwnPortions } from './OwnPortions'
import { sheetFoodFromFood } from './sheetFood'

export interface ItemFacts {
  name: string
  sub: string
  kcal: number | undefined
  isLeast: boolean
  protein: number | undefined
  guess: boolean
  portion: Portion | null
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
    ...energyOf(tryNutrients(basis, portion)?.nutrients ?? {}, basis.flags),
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
