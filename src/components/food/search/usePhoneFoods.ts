import { useState } from 'react'
import { type FoodPage, foods } from '@/contracts/foods'
import { useLater } from '@/page/api/useLater'
import type { FoodListQuery } from './filter/foodLists'

// One list from the phone. The last answer stays until the next one is there, so that nothing blinks at every letter.
export function usePhoneFoods(query: FoodListQuery | null): FoodPage | undefined {
  const page = useLater(foods.list, query && { query })
  const [shown, setShown] = useState<FoodPage>()
  if (query ? page && page !== shown : shown) setShown(page)
  return shown
}
