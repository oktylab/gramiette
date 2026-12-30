'use client'
import type { ReactElement } from 'react'
import { foodItem, ItemRow, type Items } from '@/components/food'
import type { ListedFood } from '@/components/food/item/items'
import { foods } from '@/contracts/foods'
import { habits } from '@/contracts/habits'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'

interface KnownProductsProps {
  items: Items
  /** only those whose code begins like this */
  typed: string
  onOpen: (food: ListedFood) => void
}

// The products somebody had already, one tap away and without a code.
export function KnownProducts({ items, typed, onOpen }: KnownProductsProps): ReactElement | null {
  const { t } = useApp()
  const recent = useAnswer(habits.recent, {}).data?.items ?? []
  const own = useAnswer(foods.own, {}).data?.items ?? []
  const all = new Map([...recent, ...own].map((food) => [food.id, food]))
  // a UPC-A is typed without the 0 that is kept before it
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
