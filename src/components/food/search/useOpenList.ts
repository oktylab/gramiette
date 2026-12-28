import { useState } from 'react'
import type { FoodList } from './foodLists'

// The list the person picked, else the `likely` one. A new search starts with none picked.
export function useOpenList(typed: string, likely: FoodList): [open: FoodList, pick: (list: FoodList) => void] {
  const [picked, setPicked] = useState<FoodList | null>(null)
  if (picked && !typed) setPicked(null)
  return [picked ?? likely, setPicked]
}
