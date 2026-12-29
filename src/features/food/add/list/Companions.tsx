'use client'
import type { ReactElement } from 'react'
import { entryCall, FoodRow, type Where } from '@/components/food'
import { type Companion, diary } from '@/contracts/diary'
import { useLogTo } from '@/features/food/useLogTo'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { MOST } from './Companions.const'

interface CompanionsProps {
  at: Where
  onFood: (id: string) => void
}

// A meal that is started: what usually goes with what is in it.
export function Companions({ at, onFood }: CompanionsProps): ReactElement | null {
  const { t } = useApp()
  const { log } = useLogTo(at)
  const { date, meal } = at
  const usual = useAnswer(diary.companions, { query: { date } }).data?.meals[meal]?.slice(0, MOST) ?? []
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
