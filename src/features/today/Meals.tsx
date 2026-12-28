import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'
import type { DiaryDay } from '@/contracts/diary'
import { useApp } from '@/page/app/useApp'
import { MealSection } from './MealSection'
import type { Open } from './opened'

interface Props {
  day: DiaryDay | undefined
  before: DiaryDay | undefined
  /** the target of the day, kcal */
  energy: number | undefined
  onOpen: Open
}

export function Meals({ day, before, energy = 0, onOpen }: Props): ReactElement {
  const { user } = useApp()
  if (!day) return <Skeleton height={220} />
  const split = user.settings.mealSplit
  const share = (id: string): number | null => (split.enabled && (energy * (split.pct[id] ?? 0)) / 100) || null
  return (
    <section className="sect-b meals">
      {day.meals.map((meal) => (
        <MealSection key={meal.id} date={day.date} meal={meal} goal={share(meal.id)} before={before} onOpen={onOpen} />
      ))}
    </section>
  )
}
