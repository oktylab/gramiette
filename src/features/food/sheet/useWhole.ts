import { useEffect, useRef } from 'react'
import { type SheetFood, sheetFoodFromFood } from '@/components/food'
import { foods } from '@/contracts/foods'
import { foodUpdates } from '@/contracts/foodUpdates'
import { ask, invalidate } from '@/page/api/ask'

// A product found by searching comes without its minerals. Opening it asks for the whole label once. Without a
// connection what the search said stays, and the next time asks again.
export function useWhole(food: SheetFood, onWhole: (food: SheetFood) => void): void {
  const latest = useRef(onWhole)
  useEffect(() => {
    latest.current = onWhole
  })
  const id = food.qualityFlags?.includes('partial') ? food.foodId : null
  useEffect(() => {
    if (!id) return
    let isHere = true
    ask(foodUpdates.save, { params: { id } }).then(
      ({ food: whole }) => {
        invalidate(foods)
        if (isHere) latest.current(sheetFoodFromFood(whole))
      },
      () => undefined,
    )
    return () => {
      isHere = false
    }
  }, [id])
}
