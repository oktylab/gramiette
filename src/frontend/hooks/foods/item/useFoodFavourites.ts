import { useQuery, useMutation, useMutationState } from '@tanstack/react-query'
import { useMemo } from 'react'
import { type FoodStarState, foodMutations } from '@/frontend/queries/foodMutations'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodFavourites {
  ids: Set<string>
  toggle: (foodId: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodFavourites(): FoodFavourites {
  const { data } = useQuery(foodQueries.favourites())
  const { mutationKey } = foodMutations.star()
  const { mutate: star } = useMutation(foodMutations.star())
  const taps = useMutationState<FoodStarState>({ filters: { mutationKey, status: 'pending' } })
  const ids = useMemo(() => {
    const starred = new Set(data?.items.map(({ id }) => id))
    for (const { variables } of taps) {
      if (variables?.isStarred) starred.add(variables.id)
      else if (variables) starred.delete(variables.id)
    }
    return starred
  }, [data, taps])
  return { ids, toggle: (id) => star({ id, isStarred: !ids.has(id) }) }
}
