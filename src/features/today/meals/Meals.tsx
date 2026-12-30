import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'
import type { DiaryDay } from '@/contracts/diary'
import { MealSection } from './MealSection'
import { useMoveFood } from './useMoveFood'
import type { Open } from '@/features/today/opened'

interface MealsProps {
  day: DiaryDay | undefined
  onOpen: Open
}

export function Meals({ day, onOpen }: MealsProps): ReactElement {
  const list = useMoveFood(day)
  if (!day) return <Skeleton height={220} />
  return (
    <section ref={list} className="sect-b meals">
      {day.meals.map((meal) => (
        <MealSection key={meal.id} date={day.date} meal={meal} onOpen={onOpen} />
      ))}
    </section>
  )
}
