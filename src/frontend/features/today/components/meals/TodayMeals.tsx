import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiPanel } from '@/frontend/components/ui'
import { useTodayMoveFood } from '@/frontend/features/today/hooks/useTodayMoveFood'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { TodayMealSection } from './TodayMealSection'
import { diaryQueries } from '@/frontend/queries/diaryQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayMealsProps {
  date: string
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayMeals({ date, onOpen }: TodayMealsProps): ReactElement {
  const { data: day } = useSuspenseQuery(diaryQueries.day(date))
  const list = useTodayMoveFood(day)
  return (
    <UiPanel as={<section ref={list} className="group/carry data-carrying:select-none" />}>
      {day.meals.map((meal) => (
        <TodayMealSection key={meal.id} date={day.date} meal={meal} onOpen={onOpen} />
      ))}
    </UiPanel>
  )
}
