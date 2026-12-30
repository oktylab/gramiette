import { type DrinkKind, DRINKS } from '@/config/drinks'

export function drinkOf(id: string): DrinkKind {
  const drink = DRINKS.find((one) => one.id === id)
  if (!drink) throw new Error(`${id} is not in the list`)
  return drink
}
