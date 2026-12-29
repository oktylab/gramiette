import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { recipes } from '@/contracts/recipes'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import type { Own } from './ownItems'

interface OwnAnswer {
  own: Own | null
  error: ApiError | null
  retry: () => void
}

export function useOwn(): OwnAnswer {
  const foodList = useAnswer(foods.own, {})
  const recipeList = useAnswer(recipes.list, {})
  const starList = useAnswer(favourites.list, {})
  const failed = [foodList, recipeList, starList].find(({ data, error }) => error && !data)
  const [foodsHere, recipesHere, starsHere] = [foodList.data, recipeList.data, starList.data]
  return {
    own:
      foodsHere && recipesHere && starsHere
        ? { foods: foodsHere.items, recipes: recipesHere.items, starred: starsHere.items }
        : null,
    error: failed?.error ?? null,
    retry: () => void failed?.reload(),
  }
}
