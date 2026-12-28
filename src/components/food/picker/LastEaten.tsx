import type { ReactNode } from 'react'
import { ItemRow } from '@/components/food/ItemRow'
import { foodItem } from '@/components/food/items'
import type { Items } from '@/components/food/useItems'
import type { Food } from '@/contracts/foods'
import { habits } from '@/contracts/habits'
import { useAnswer } from '@/page/api/useAnswer'

// For before a word is typed.
export function LastEaten({ items, onPick }: { items: Items; onPick: (food: Food) => void }): ReactNode {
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
