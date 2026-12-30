import { diary, type DiaryDay } from '@/contracts/diary'
import { targets, type DayTargets } from '@/contracts/targets'
import { useLater } from '@/page/api/useLater'

export interface ShownDay {
  day: DiaryDay | undefined
  goals: DayTargets | undefined
}

// What is there of a day already, for the sheets and for Health Connect. The cards wait for theirs.
export function useDay(date: string | null): ShownDay {
  const day = useLater(diary.day, date ? { params: { date } } : null)
  const goals = useLater(targets.get, date ? { query: { date } } : null)
  return { day, goals }
}
