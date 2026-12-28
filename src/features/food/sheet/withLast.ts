import { type Items, type ListedFood, type SheetFood, sheetFoodFromFood } from '@/components/food'

// With the amount it was logged with last, which not every list says itself.
export function withLast(food: ListedFood, { last }: Items): SheetFood {
  return { ...sheetFoodFromFood(food), last: food.last ?? last.get(food.id) ?? null }
}
