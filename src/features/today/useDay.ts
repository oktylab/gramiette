import { diary, type DiaryDay } from '@/contracts/diary'
import { stack, type StackItem } from '@/contracts/stack'
import { targets, type DayTargets } from '@/contracts/targets'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'

export interface ShownDay {
  day: DiaryDay | undefined
  goals: DayTargets | undefined
  supplements: StackItem[] | undefined
  /** of the diary; without the other two the day is still there */
  error: ApiError | null
  reload: () => Promise<void>
}

export function useDay(date: string | null): ShownDay {
  const { data: day, error, reload } = useAnswer(diary.day, date ? { params: { date } } : null)
  const { data: goals } = useAnswer(targets.get, date ? { query: { date } } : null)
  const { data: taken } = useAnswer(stack.list, date ? { query: { date } } : null)
  return { day, goals, supplements: taken?.items, error, reload }
}
