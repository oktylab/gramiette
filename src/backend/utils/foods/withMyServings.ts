import { isOwnPortion } from '@/shared/calculations/foods/measure'
import type { Serving } from '@/shared/schemas/foods/food'
import type { MyServing } from '@/shared/schemas/foods/servings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withMyServings<T extends { servings: Serving[] }>(food: T, mine: readonly MyServing[]): T {
  if (!mine.length) return food
  const own = mine.map(({ foodId: _foodId, ...serving }) => serving)
  return { ...food, servings: [...food.servings.filter(({ id }) => !isOwnPortion(`serving:${id}`)), ...own] }
}
