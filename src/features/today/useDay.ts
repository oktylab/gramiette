import { diary, type DiaryDay } from '@/contracts/diary'
import { targets, type DayTargets } from '@/contracts/targets'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'

export interface ShownDay {
  day: DiaryDay | undefined
  goals: DayTargets | undefined
  /** of the diary; without the goals the day is still there */
  error: ApiError | null
  reload: () => Promise<void>
}

export function useDay(date: string | null): ShownDay {
  const { data: day, error, reload } = useAnswer(diary.day, date ? { params: { date } } : null)
  const { data: goals } = useAnswer(targets.get, date ? { query: { date } } : null)
  return { day, goals, error, reload }
}
