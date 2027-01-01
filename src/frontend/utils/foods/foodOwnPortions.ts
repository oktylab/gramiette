import { isOwnPortion } from '@/shared/calculations/foods/measure'
import type { NutritionBasis, Portion } from '@/shared/schemas/foods/food'
import type { MyServing } from '@/shared/schemas/foods/servings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withOwnPortions(basis: NutritionBasis, foodId: string | null, mine: MyServing[] = []): NutritionBasis {
  const servings = basis.servings ?? []
  const own = mine.filter((portion) => portion.foodId === foodId && !servings.some(({ id }) => id === portion.id))
  if (!own.length) return basis
  return { ...basis, servings: [...servings, ...own.map(({ foodId: _, ...serving }) => serving)] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function portionStillThere(portion: Portion | null | undefined, mine: MyServing[] | undefined): Portion | null {
  if (!portion) return null
  const { amount, unit } = portion
  const isGone = isOwnPortion(unit) && mine && !mine.some(({ id }) => `serving:${id}` === unit)
  return isGone ? null : { amount, unit }
}
