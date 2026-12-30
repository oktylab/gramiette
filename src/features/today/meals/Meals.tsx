'use client'
import { type ReactElement, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { diary, type DiaryDay } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import type { Open } from '@/features/today/day/opened'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useData } from '@/page/api/useData'
import { LiftedRow } from '@/page/gestures/rows/LiftedRow'
import { MealSection } from './MealSection'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useMoveFood(day: DiaryDay): RefObject<HTMLElement | null> {
  const list = useRef<HTMLElement>(null)
  const lift = useRef<LiftedRow | null>(null)
  const change = useChange()
  const latest = useRef(change)
  useEffect(() => {
    latest.current = change
  })

  useEffect(() => {
    if (!list.current) return undefined
    const lifted = new LiftedRow(list.current, ({ row, group, place }) => {
      const { entry: id } = row.dataset
      const { meal: mealSlot } = group.dataset
      if (!id || !mealSlot) return Promise.resolve(false)
      const work = (): Promise<unknown> => ask(diaryEntries.move, { params: { id }, body: { mealSlot, place } })
      return latest.current({ changed: diaryEntries, work })
    })
    lift.current = lifted
    return () => lifted.stop()
  }, [])

  useLayoutEffect(() => lift.current?.settle(), [day])
  return list
}
