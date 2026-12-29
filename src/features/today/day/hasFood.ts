import type { DiaryDay } from '@/contracts/diary'

export const hasFood = (day: DiaryDay | undefined): day is DiaryDay =>
  !!day?.meals.some(({ entries }) => entries.length > 0)
