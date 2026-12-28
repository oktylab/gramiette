import type { Portion, Serving } from '@/domain/food'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { isMeasure, isPiece } from './portionLabel'

// A pack up to this size is drunk whole.
const ONE_DRINK_ML = 500

// The reader of the USDA's tables numbers its portions p1, p2. They describe the food and not a pack.
const isOfTable = ({ id }: Serving): boolean => /^p\d+$/.test(id)
const isReference = ({ label }: Serving): boolean => /\breference serving\b/i.test(label)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the amount starts for a food never logged before. People who train weigh their food, so that is 100 g, unless the
// label names a serving, or it is a food that is counted, like an egg.
export function defaultAmount(food: NutritionBasis, imperial: boolean): Portion {
  return ofLabel(food, imperial) ?? ofPieces(food) ?? ofPack(food, imperial) ?? byMeasure(food.basisUnit, imperial)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofLabel({ servings = [], defaultServingId }: NutritionBasis, imperial: boolean): Portion | null {
  const usual = servings.find(({ id }) => id === defaultServingId)
  if (!usual) return null
  // "25 cl" says no more than 250 ml does
  if (!imperial && usual.unit !== 'serving' && isMeasure(usual.label))
    return { amount: Math.round(usual.quantity), unit: usual.unit }
  return isOfTable(usual) || isReference(usual) ? null : one(usual)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of a food that has only servings there is no other amount, whatever they are called.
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
