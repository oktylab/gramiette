'use client'
import type { ReactElement } from 'react'
import { entryCall } from '@/components/food/log/logFood'
import { FoodRow } from '@/components/food/row/FoodRow'
import type { Where } from '@/components/food/log/entry'
import { useLogTo } from '@/components/food/log/useLogTo'
import { type Companion, diary } from '@/contracts/diary'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'

const MOST = 2

interface CompanionsProps {
  at: Where
  onFood: (id: string) => void
}

export function Companions({ at, onFood }: CompanionsProps): ReactElement | null {
  const { t } = useApp()
  const { log } = useLogTo(at)
  const { date, meal } = at
  const usual = useData(diary.companions, { query: { date } }).meals[meal]?.slice(0, MOST) ?? []
  if (!usual.length) return null
  const add = ({ foodId, name, amount, unit }: Companion): Promise<boolean> =>
    log([entryCall({ date, mealSlot: meal, foodId, amount, unit, sourceKind: 'recent' })], tidyName(name))
  return (
    <>
      {usual.map((food) => (
        <FoodRow
          key={food.foodId}
          name={food.name}
          icon={food.icon}
          pic={food.imageUrl}
          sub={t('food.with', { name: food.with })}
          kcal={food.energy ?? undefined}
          onOpen={() => onFood(food.foodId)}
          onAdd={() => add(food)}
        />
      ))}
    </>
  )
}
