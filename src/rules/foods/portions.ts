import type { NutritionBasis, Portion, Serving } from '@/domain/food'
import { isMeasure, tryToBasis } from './measure'

const ONE_DRINK_ML = 500

const BY_WEIGHT = ['g', 'grams?', 'kg', 'oz', 'ounces?', 'lb', 'pounds?']

const BY_VOLUME = ['ml', 'l', 'lit(er|re)s?', 'fl', 'cups?', 'tbsp', 'tablespoons?', 'tsp', 'teaspoons?', 'pints?']

const BY_VESSEL = ['quarts?', 'scoop', 'can', 'bottle', 'container', 'package', 'pkg']

const BY_RULE = ['reference', 'nlea', 'serving', 'portion']

const MEASURED = new RegExp(`\\b(${[...BY_WEIGHT, ...BY_VOLUME, ...BY_VESSEL, ...BY_RULE].join('|')})\\b`, 'i')

const isOfTable = ({ id }: Serving): boolean => /^p\d+$/.test(id)

const isReference = ({ label }: Serving): boolean => /\breference serving\b/i.test(label)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function defaultAmount(food: NutritionBasis, imperial: boolean): Portion {
  return ofLabel(food, imperial) ?? ofPieces(food) ?? ofPack(food, imperial) ?? byMeasure(food.basisUnit, imperial)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofLabel({ servings = [], defaultServingId }: NutritionBasis, imperial: boolean): Portion | null {
  const usual = servings.find(({ id }) => id === defaultServingId)
  if (!usual) return null
  if (!imperial && usual.unit !== 'serving' && isMeasure(usual.label))
    return { amount: Math.round(usual.quantity), unit: usual.unit }
  return isOfTable(usual) || isReference(usual) ? null : one(usual)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofPieces({ servings = [], basisUnit }: NutritionBasis): Portion | null {
  const piece = servings.find((serving) => isOfTable(serving) && isPiece(serving.label))
  const only = basisUnit === 'serving' ? servings[0] : undefined
  const counted = piece ?? only
  return counted ? one(counted) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofPack({ basisUnit, packageQuantity: pack }: NutritionBasis, imperial: boolean): Portion | null {
  if (basisUnit !== 'ml' || pack?.unit !== 'ml' || pack.quantity > ONE_DRINK_ML) return null
  return imperial ? { amount: 1, unit: 'package' } : { amount: Math.round(pack.quantity), unit: 'ml' }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function byMeasure(basisUnit: NutritionBasis['basisUnit'], imperial: boolean): Portion {
  if (basisUnit === 'ml') return imperial ? { amount: 8, unit: 'fl_oz' } : { amount: 100, unit: 'ml' }
  return imperial ? { amount: 3.5, unit: 'oz' } : { amount: 100, unit: 'g' }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function one({ id }: Serving): Portion {
  return { amount: 1, unit: `serving:${id}` }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function portionFor(food: NutritionBasis, last: Portion | null | undefined, imperial: boolean): Portion {
  if (!last) return defaultAmount(food, imperial)
  const { amount, unit } = last
  const isOwn = amount > 0 && unit.startsWith('serving:u-')
  return isOwn || typeof tryToBasis(food, last) === 'number' ? { amount, unit } : defaultAmount(food, imperial)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isPiece(label: string): boolean {
  const [count, ...what] = label.trim().split(/\s+/)
  return count === '1' && what.length > 0 && !MEASURED.test(what.join(' '))
}

type OwnServing = Serving & { foodId: string }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withMyServings<T extends { servings: Serving[] }>(food: T, mine: readonly OwnServing[]): T {
  if (!mine.length) return food
  const own = mine.map(({ foodId: _foodId, ...serving }) => serving)
  return { ...food, servings: [...food.servings.filter(({ id }) => !id.startsWith('u-')), ...own] }
}
