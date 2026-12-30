'use client'
import type { ReactElement } from 'react'
import { diary } from '@/contracts/diary'
import type { Open } from '@/features/today/opened'
import { useData } from '@/page/api/useData'
import { MealSection } from './MealSection'
import { useMoveFood } from './useMoveFood'

export function Meals({ date, onOpen }: { date: string; onOpen: Open }): ReactElement {
  const day = useData(diary.day, { params: { date } })
  const list = useMoveFood(day)
  return (
    <section ref={list} className="sect-b meals">
      {day.meals.map((meal) => (
        <MealSection key={meal.id} date={day.date} meal={meal} onOpen={onOpen} />
      ))}
    </section>
  )
}
