import type { SheetFood } from '@/components/food'
import type { Entry } from '@/contracts/diaryEntries'

interface Asked {
  food: SheetFood
  entry?: Entry
  date: string
  meal: string
}

// A new food, entry, meal or day starts the form again.
export function formKey({ food, entry, date, meal }: Asked): string {
  return [entry?.id, food.foodId ?? food.recipeId ?? food.name, date, meal].join('|')
}
