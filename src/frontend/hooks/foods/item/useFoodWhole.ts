import { useMutation } from '@tanstack/react-query'
import { useEffect, useEffectEvent } from 'react'
import { type FoodSheetFood, sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodWhole(food: FoodSheetFood, onWhole: (food: FoodSheetFood) => void): void {
  const { mutate } = useMutation(foodMutations.update({ isQuiet: true }))
  const tell = useEffectEvent(onWhole)
  const id = food.qualityFlags?.includes('partial') ? food.foodId : null

  useEffect(() => {
    if (id) mutate(id, { onSuccess: ({ item }) => tell(sheetFoodFromFood(item)) })
  }, [id, mutate])
}
