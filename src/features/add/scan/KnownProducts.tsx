'use client'
import type { ReactElement } from 'react'
import { foodItem, type ListedFood } from '@/components/food/item/item'
import { ItemRow } from '@/components/food/row/ItemRow'
import type { Items } from '@/components/food/item/useItems'
import { foods } from '@/contracts/foods'
import { habits } from '@/contracts/habits'
import { useLater } from '@/page/api/useLater'
import { useApp } from '@/page/app/useApp'

interface KnownProductsProps {
  items: Items
  typed: string
  onOpen: (food: ListedFood) => void
}

export function KnownProducts({ items, typed, onOpen }: KnownProductsProps): ReactElement | null {
  const { t } = useApp()
  const recent = useLater(habits.recent, {})?.items ?? []
  const own = useLater(foods.own, {})?.items ?? []
  const all = new Map([...recent, ...own].map((food) => [food.id, food]))
  const fits = ({ barcode }: ListedFood): boolean =>
    !!barcode && (barcode.startsWith(typed) || barcode.startsWith(`0${typed}`))
  const known = [...all.values()].filter(fits)
  if (!known.length) return null
  return (
    <section>
      <h2 className="code-h">{t('food.yourProducts')}</h2>
      <div className="sect-b">
        {known.map((food) => (
          <ItemRow key={food.id} item={foodItem(food)} items={items} onOpen={() => onOpen(food)} />
        ))}
      </div>
    </section>
  )
}
