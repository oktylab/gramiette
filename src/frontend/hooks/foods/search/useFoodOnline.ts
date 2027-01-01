import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { Food } from '@/shared/schemas/foods/foods'
import { FOOD_SEARCH } from '@/frontend/config/foods/foodSearch'
import { useAppDebounced } from '@/frontend/hooks/app/useAppDebounced'
import { ApiError } from '@/frontend/services/api/ApiError'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodOnline {
  items: Food[]
  isAsking: boolean
  error: unknown
  retry: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodOnline(typed: string, isAllowed: boolean): FoodOnline {
  const settled = useAppDebounced(typed, FOOD_SEARCH.stoppedMs)
  const [again, setAgain] = useState<string | null>(null)
  const isWanted = isAllowed && typed.length >= FOOD_SEARCH.fewestLettersOnline
  const isSettled = settled === typed
  const isAgain = again === typed
  const { data, error, isFetching, refetch } = useQuery({
    ...foodQueries.products(typed, isAgain),
    enabled: isWanted && isSettled,
  })
  const isOvertaken = error instanceof ApiError && error.code === 'superseded'
  return {
    items: (isWanted && data?.items) || [],
    isAsking: isWanted && (!isSettled || (isFetching && !data)),
    error: isFetching || isOvertaken ? null : error,
    retry: () => (isAgain ? void refetch() : setAgain(typed)),
  }
}
