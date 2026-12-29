import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'
import type { DiaryDay } from '@/contracts/diary'
import { MealSection } from './MealSection'
import type { Open } from './opened'

interface Props {
  day: DiaryDay | undefined
  onOpen: Open
}

export function Meals({ day, onOpen }: Props): ReactElement {
  if (!day) return <Skeleton height={220} />
  return (
    <section className="sect-b meals">
      {day.meals.map((meal) => (
        <MealSection key={meal.id} date={day.date} meal={meal} onOpen={onOpen} />
      ))}
    </section>
  )
}
