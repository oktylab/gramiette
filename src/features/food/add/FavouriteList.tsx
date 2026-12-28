'use client'
import type { ReactElement, ReactNode } from 'react'
import { foodItem, ItemRow, type Items } from '@/components/food'
import { ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { AddRow } from './addRow'

interface FavouriteListProps {
  items: Items
  row: AddRow
  /** the first row */
  first: ReactNode
}

export function FavouriteList({ items, row, first }: FavouriteListProps): ReactElement | null {
  const { t } = useApp()
  const { items: starred, error, reload } = items.favourites
  if (!starred) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : null
  return (
    <div className="sect-b">
      {first}
      {starred.map((food) => (
        <ItemRow key={food.id} item={foodItem(food)} items={items} {...row(foodItem(food))} />
      ))}
    </div>
  )
}
