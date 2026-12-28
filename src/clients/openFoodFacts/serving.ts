import type { Serving } from '@/domain/food'
import { amountIn } from '@/rules/foods/serving'
import { isEmpty, labelSets, nutriments, valuesFor } from './labelValues'
import type { OffProduct } from './product'

type Unit = 'g' | 'ml'

const LONGEST_LABEL = 80
const PACK_UNITS: Partial<Record<string, Unit>> = { g: 'g', kg: 'g', ml: 'ml', cl: 'ml', l: 'ml' }
// also where it is one of several figures: "6 x 33 cl, 2,1 kg"
const VOLUME = /\d\s*[mcd]?l\b/i

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the pack is measured in.
export function unitOfPack(product: OffProduct): Unit {
  const { quantity, product_quantity_unit: unit, serving_quantity_unit: servingUnit } = product
  const onPack =
    PACK_UNITS[unit.toLowerCase()] ?? (VOLUME.test(quantity) ? 'ml' : undefined) ?? amountIn(quantity)?.unit
  if (onPack) return onPack
  // the pack says nothing: the serving does, unless it is the glass that a powder makes
  const madeFromIt =
    labelSets(product, 'prepared').length > 0 ||
    Object.keys(product.nutriments).some((key) => key.includes('_prepared'))
  const ofServing = servingUnit.toLowerCase() || amountIn(product.serving_size)?.unit
  return ofServing === 'ml' && !madeFromIt ? 'ml' : 'g'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The values of a soup are stated per 100 ml of it although its powder is sold in grams.
export function preparedPerMl(product: OffProduct): boolean {
  if (product.nutrition_data_prepared_per.toLowerCase() === '100ml') return true
  const sets = labelSets(product, 'prepared')
  return sets.some(({ per }) => per === '100ml') && !sets.some(({ per }) => per === '100g')
}

export interface Sold {
  unit: Unit
  /** the label has no values as sold, only for what is made from it */
  prepared: boolean
  /** in 100 g or 100 ml */
  kcal: number | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null when the label states none, or one of something else than the values are for.
export function servingAmount(product: OffProduct, { unit, prepared, kcal }: Sold): number | null {
  const written = amountIn(product.serving_size)
  // half of the products have the weight of a serving only in its text
  const amount = product.serving_quantity || (written?.unit === unit ? written.quantity : null)
  // a serving of 15 g powder says nothing about how much of the drink that is
  const ofSomethingElse = prepared
    ? unit === 'ml' && product.serving_quantity_unit.toLowerCase() !== 'ml'
    : amount !== null && isOfTheDrink(product, amount, kcal)
  return ofSomethingElse ? null : amount
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function servingsOf(product: OffProduct, amount: number | null, unit: Unit, perServing: boolean): Serving[] {
  const serving = (label: string, quantity: number, of: Serving['unit']): Serving[] => [
    { id: 'serving', label: (product.serving_size || label).slice(0, LONGEST_LABEL), quantity, unit: of },
  ]
  if (amount) return serving(`${amount} ${unit}`, amount, unit)
  return perServing ? serving('1 serving', 1, 'serving') : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "One serving: 200 ml" on a chocolate powder is the drink, not 200 g of powder. A label that also states prepared values
// and no serving as sold means the drink, unless that much powder holds no more energy than the serving made from it.
function isOfTheDrink(product: OffProduct, amount: number, kcal: number | undefined): boolean {
  const made = nutriments(product, 'prepared')
  const perServing = valuesFor(made, 'prepared_serving')
  if (isEmpty(perServing) && isEmpty(valuesFor(made, 'prepared_100g'))) return false
  if (!isEmpty(valuesFor(nutriments(product, 'as_sold'), 'serving'))) return false
  const { energy } = perServing.nutrients
  return energy === undefined || kcal === undefined || (kcal * amount) / 100 > energy
}
