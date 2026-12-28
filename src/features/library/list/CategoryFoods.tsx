'use client'
import type { ReactElement } from 'react'
import { SearchResults, useFoodSearch, useItems } from '@/components/food'
import { categoryName } from '@/components/food/categoryName'
import { Chips } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { FoodRowOf } from './useFoodRow'

interface CategoryFoodsProps {
  category: string
  rowOf: FoodRowOf
  onLeave: () => void
}

export function CategoryFoods({ category, rowOf, onLeave }: CategoryFoodsProps): ReactElement {
  const { t } = useApp()
  const items = useItems()
  const search = useFoodSearch({ own: false, filters: { category } })
  return (
    <>
      <div className="mb-[var(--gap)]">
        <Chips
          value={category}
          onChange={onLeave}
          options={[{ value: category, label: categoryName(t, category), icon: 'xmark' }]}
        />
      </div>
      <SearchResults search={search} items={items} row={rowOf} />
    </>
  )
}
