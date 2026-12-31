import { useQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiPanel } from '@/frontend/components/ui'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { FoodItemRow } from '@/frontend/components/foods/row/FoodItemRow'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { useApp } from '@/frontend/hooks/app/useApp'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddKnownProductsProps {
  items: FoodItems
  typed: string
  onOpen: (food: FoodItem) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddKnownProducts({ items, typed, onOpen }: AddKnownProductsProps): ReactElement | null {
  const { t } = useApp()
  const recent = useQuery(diaryQueries.recentFoods()).data?.items ?? []
  const own = useQuery(foodQueries.own()).data?.items ?? []
  const all = new Map([...recent, ...own].map((food) => [food.id, food]))
  const fits = ({ barcode }: FoodItem): boolean =>
    !!barcode && (barcode.startsWith(typed) || barcode.startsWith(`0${typed}`))
  const known = [...all.values()].filter(fits)
  if (!known.length) return null
  return (
    <section>
      <h2 className="mb-4 text-20 font-650">{t('food.yourProducts')}</h2>
      <UiPanel>
        {known.map((food) => (
          <FoodItemRow key={food.id} item={food} items={items} onOpen={() => onOpen(food)} />
        ))}
      </UiPanel>
    </section>
  )
}
