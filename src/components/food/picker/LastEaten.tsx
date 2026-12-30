import type { ReactElement } from 'react'
import { ItemRow, type ItemRowProps } from '@/components/food/row/ItemRow'
import { foodItem, type Item } from '@/components/food/item/items'
import type { Items } from '@/components/food/item/useItems'
import { habits } from '@/contracts/habits'
import { useAnswer } from '@/page/api/useAnswer'

interface LastEatenProps {
  items: Items
  /** what the row of a food can do */
  row: (item: Item) => Pick<ItemRowProps, 'onOpen' | 'onAdd' | 'isIn'>
}

// For before a word is typed.
export function LastEaten({ items, row }: LastEatenProps): ReactElement | null {
  const recent = useAnswer(habits.recent, {}).data?.items ?? []
  if (!recent.length) return null
  return (
    <div className="sect-b">
      {recent.map((food) => (
        <ItemRow key={food.id} item={foodItem(food)} items={items} {...row(foodItem(food))} />
      ))}
    </div>
  )
}
