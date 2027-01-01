import { useSyncExternalStore } from 'react'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { type FoodAddAsked, foodAdding } from '@/frontend/services/foods/FoodAdding'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodAdding(): FoodAddAsked | null {
  const path = useAppPath()
  const asked = useSyncExternalStore(foodAdding.subscribe, foodAdding.now, () => null)
  return asked?.on === path ? asked : null
}
