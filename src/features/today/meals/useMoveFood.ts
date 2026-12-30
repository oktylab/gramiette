import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import type { DiaryDay } from '@/contracts/diary'
import { diaryEntries } from '@/contracts/diaryEntries'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { LiftedRow } from '@/page/gestures/rows/LiftedRow'

// A food that is held can be put into another meal, or to another place in its own.
export function useMoveFood(day: DiaryDay | undefined): RefObject<HTMLElement | null> {
  const list = useRef<HTMLElement>(null)
  const lift = useRef<LiftedRow | null>(null)
  const change = useChange()
  const latest = useRef(change)
  useEffect(() => {
    latest.current = change
  })
  const isThere = !!day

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
  }, [isThere])

  useLayoutEffect(() => lift.current?.settle(), [day])
  return list
}
