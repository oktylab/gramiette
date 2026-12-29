import { DRINKS, type DrinkKind } from '@/config/drinks'

// The drink of the list with this id.
export function drinkOf(id: string): DrinkKind {
  const drink = DRINKS.find((one) => one.id === id)
  if (!drink) throw new Error(`${id} is not in the list`)
  return drink
}
