import { useState } from 'react'
import { type FoodPage, foods } from '@/contracts/foods'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import type { FoodListQuery } from './filter/foodLists'

export interface PhoneFoods {
  page: FoodPage | undefined
  /** the first answer is not here yet */
  isWaiting: boolean
  error: ApiError | null
  retry: () => Promise<void>
}

// One list from the phone. The last answer stays until the next one is there, so that nothing blinks at every letter.
export function usePhoneFoods(query: FoodListQuery | null): PhoneFoods {
  const { data, error, reload } = useAnswer(foods.list, query && { query })
  const [shown, setShown] = useState<FoodPage>()
  if (query ? data && data !== shown : shown) setShown(data)
  return { page: shown, isWaiting: query !== null && !shown && !error, error, retry: reload }
}
