import { useMutation } from '@tanstack/react-query'
import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react'
import type { DiaryDay } from '@/shared/schemas/diary/diary'
import { TodayLiftedRow } from '@/frontend/features/today/services/TodayLiftedRow'
import { diaryMutations } from '@/frontend/queries/diaryMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayMoveFood(day: DiaryDay): RefObject<HTMLElement | null> {
  const list = useRef<HTMLElement>(null)
  const lift = useRef<TodayLiftedRow | null>(null)
  const { mutateAsync } = useMutation(diaryMutations.move())
  const move = useEffectEvent((id: string, body: { mealSlot: string; place: number }) =>
    mutateAsync({ id, ...body }).then(
      () => true,
      () => false,
    ),
  )
  useEffect(() => {
    if (!list.current) return undefined
    const lifted = new TodayLiftedRow(list.current, ({ row, group, place }) => {
      const { entry: id } = row.dataset
      const { meal: mealSlot } = group.dataset
      return id && mealSlot ? move(id, { mealSlot, place }) : Promise.resolve(false)
    })
    lift.current = lifted
    return () => lifted.stop()
  }, [])
  useLayoutEffect(() => lift.current?.settle(), [day])
  return list
}
