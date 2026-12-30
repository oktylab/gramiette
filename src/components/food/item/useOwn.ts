import { favourites } from '@/contracts/favourites'
import { foods } from '@/contracts/foods'
import { recipes } from '@/contracts/recipes'
import { useData } from '@/page/api/useData'
import type { Own } from './ownItems'

// All that the person made or keeps.
export function useOwn(): Own {
  const { items: starred } = useData(favourites.list, {})
  return { foods: useData(foods.own, {}).items, recipes: useData(recipes.list, {}).items, starred }
}
