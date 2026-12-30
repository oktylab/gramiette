import type { DayEntry, DiaryDay } from '@/contracts/diary'

export type Meal = DiaryDay['meals'][number]

export type Opened =
  { is: 'details' | 'day' | 'weigh' } | { is: 'entry'; entry: DayEntry } | { is: 'copyMeal' | 'saveMeal'; meal: Meal }

export type Open = (sheet: Opened) => void

export interface DayCardProps {
  date: string
  onOpen: Open
}
