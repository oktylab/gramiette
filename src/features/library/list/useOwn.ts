import type { ListedFood } from '@/components/food'
import { foods } from '@/contracts/foods'
import { type ListedRecipe, recipes } from '@/contracts/recipes'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'

interface Own {
  foods: ListedFood[]
  recipes: ListedRecipe[]
}

interface OwnAnswer {
  own: Own | null
  error: ApiError | null
  retry: () => void
}

export function useOwn(): OwnAnswer {
  const foodList = useAnswer(foods.own, {})
  const recipeList = useAnswer(recipes.list, {})
  const failed = [foodList, recipeList].find(({ data, error }) => error && !data)
  return {
    own: foodList.data && recipeList.data ? { foods: foodList.data.items, recipes: recipeList.data.items } : null,
    error: failed?.error ?? null,
    retry: () => void failed?.reload(),
  }
}
