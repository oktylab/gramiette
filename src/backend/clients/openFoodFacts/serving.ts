import type { Serving } from '@/shared/schemas/foods/food'
import { isEmpty, labelSets, nutriments, valuesFor } from './labelValues'
import type { OffProduct } from '@/backend/schemas/foods/openFoodFacts'
import { OFF_LABEL, PACK_UNITS, SERVING_UNITS } from '@/backend/config/foods/openFoodFacts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Unit = 'g' | 'ml'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unitOfPack(product: OffProduct): Unit {
  const { quantity, product_quantity_unit: unit, serving_quantity_unit: servingUnit } = product
  const onPack =
    PACK_UNITS[unit.toLowerCase()] ?? (/\d\s*[mcd]?l\b/i.test(quantity) ? 'ml' : undefined) ?? amountIn(quantity)?.unit
  if (onPack) return onPack
  const madeFromIt =
    labelSets(product, 'prepared').length > 0 ||
    Object.keys(product.nutriments).some((key) => key.includes('_prepared'))
  const ofServing = servingUnit.toLowerCase() || amountIn(product.serving_size)?.unit
  return ofServing === 'ml' && !madeFromIt ? 'ml' : 'g'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function preparedPerMl(product: OffProduct): boolean {
  if (product.nutrition_data_prepared_per.toLowerCase() === '100ml') return true
  const sets = labelSets(product, 'prepared')
  return sets.some(({ per }) => per === '100ml') && !sets.some(({ per }) => per === '100g')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Sold {
  unit: Unit
  prepared: boolean
  kcal: number | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function servingAmount(product: OffProduct, { unit, prepared, kcal }: Sold): number | null {
  const written = amountIn(product.serving_size)
  const amount = product.serving_quantity || (written?.unit === unit ? written.quantity : null)
  const ofSomethingElse = prepared
    ? unit === 'ml' && product.serving_quantity_unit.toLowerCase() !== 'ml'
    : amount !== null && isOfTheDrink(product, amount, kcal)
  return ofSomethingElse ? null : amount
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function servingsOf(product: OffProduct, amount: number | null, unit: Unit, perServing: boolean): Serving[] {
  const serving = (label: string, quantity: number, of: Serving['unit']): Serving[] => [
    { id: 'serving', label: (product.serving_size || label).slice(0, OFF_LABEL.servingLetters), quantity, unit: of },
  ]
  if (amount) return serving(`${amount} ${unit}`, amount, unit)
  return perServing ? serving('1 serving', 1, 'serving') : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOfTheDrink(product: OffProduct, amount: number, kcal: number | undefined): boolean {
  const made = nutriments(product, 'prepared')
  const perServing = valuesFor(made, 'prepared_serving')
  if (isEmpty(perServing) && isEmpty(valuesFor(made, 'prepared_100g'))) return false
  if (!isEmpty(valuesFor(nutriments(product, 'as_sold'), 'serving'))) return false
  const { energy } = perServing.nutrients
  return energy === undefined || kcal === undefined || (kcal * amount) / 100 > energy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function amountIn(text: unknown): { quantity: number; unit: 'g' | 'ml' } | null {
  const found = String(text ?? '').matchAll(
    /(?<![\d/.,])(\d+(?:[.,]\d+)?)\s*(grammes?|grams?|gr|g|ml|cl|dl|l)(?!\p{L})/giu,
  )
  const [, figure = '', word = ''] = [...found].at(-1) ?? []
  const known = SERVING_UNITS[word.toLowerCase()]
  if (!known) return null
  const [unit, times] = known
  const quantity = Number(figure.replace(',', '.')) * times
  return quantity > 0 ? { quantity, unit } : null
}
