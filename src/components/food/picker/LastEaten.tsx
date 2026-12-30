import type { ReactElement } from 'react'
import { foodItem, type Item } from '@/components/food/item/item'
import type { Items } from '@/components/food/item/useItems'
import { ItemRow, type ItemRowProps } from '@/components/food/row/ItemRow'
import { habits } from '@/contracts/habits'
import { useData } from '@/page/api/useData'

interface LastEatenProps {
  items: Items
  row: (item: Item) => Pick<ItemRowProps, 'onOpen' | 'onAdd' | 'isIn'>
}

export function LastEaten({ items, row }: LastEatenProps): ReactElement | null {
  const recent = useData(habits.recent, {}).items
  if (!recent.length) return null
  return (
    <div className="sect-b">
      {recent.map((food) => (
        <ItemRow key={food.id} item={foodItem(food)} items={items} {...row(foodItem(food))} />
      ))}
    </div>
  )
}
