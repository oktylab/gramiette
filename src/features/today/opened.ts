import type { DayEntry, DiaryDay } from '@/contracts/diary'

export type Meal = DiaryDay['meals'][number]

// The sheet that lies over Today.
export type Opened =
  | { is: 'details' | 'day' | 'addActivity' | 'weigh' }
  | { is: 'entry'; entry: DayEntry }
  | { is: 'copyMeal' | 'saveMeal'; meal: Meal }

export type Open = (sheet: Opened) => void
