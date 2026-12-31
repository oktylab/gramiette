import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiPanel } from '@/frontend/components/ui'
import { FoodItemRow } from '@/frontend/components/foods/row/FoodItemRow'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodRowActs } from '@/frontend/schemas/foods/foodRow'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { diaryQueries } from '@/frontend/queries/diaryQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodLastEatenProps {
  items: FoodItems
  row: (item: FoodItem) => FoodRowActs
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodLastEaten({ items, row }: FoodLastEatenProps): ReactElement | null {
  const recent = useSuspenseQuery(diaryQueries.recentFoods()).data.items
  if (!recent.length) return null
  return (
    <UiPanel>
      {recent.map((food) => (
        <FoodItemRow key={food.id} item={food} items={items} {...row(food)} />
      ))}
    </UiPanel>
  )
}
