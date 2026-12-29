import type { ReactElement } from 'react'
import { ItemRow } from '@/components/food/row/ItemRow'
import { foodItem } from '@/components/food/item/items'
import type { Items } from '@/components/food/item/useItems'
import type { Food } from '@/contracts/foods'
import { habits } from '@/contracts/habits'
import { useAnswer } from '@/page/api/useAnswer'

// For before a word is typed.
export function LastEaten({ items, onPick }: { items: Items; onPick: (food: Food) => void }): ReactElement | null {
  const recent = useAnswer(habits.recent, {}).data?.items ?? []
  if (!recent.length) return null
  return (
    <div className="sect-b">
      {recent.map((food) => (
        <ItemRow key={food.id} item={foodItem(food)} items={items} onOpen={() => onPick(food)} />
      ))}
    </div>
  )
}
