import type { ReactElement } from 'react'
import type { DiaryDay } from '@/contracts/diary'
import { CopyMealSheet } from './meals/CopyMealSheet'
import { DaySheet } from './day/DaySheet'
import { EditScreen } from './edit/EditScreen'
import { AddActivitySheet } from '@/features/activity'
import { goToDay } from './goToDay'
import type { Opened } from './opened'
import { SaveMealSheet } from './meals/SaveMealSheet'

interface OpenedSheetProps {
  date: string
  day: DiaryDay | undefined
  opened: Opened
  onClose: () => void
}

// The details and a food have a sheet of their own that stays, so that they can keep what was chosen in them.
export function OpenedSheet({ date, day, opened, onClose }: OpenedSheetProps): ReactElement | null {
  switch (opened.is) {
    case 'day':
      return day ? <DaySheet date={date} info={day.day} onClose={onClose} /> : null
    case 'edit':
      return <EditScreen onClose={onClose} />
    case 'addActivity':
      return <AddActivitySheet date={date} onAdded={goToDay} onClose={onClose} />
    case 'copyMeal':
      return <CopyMealSheet date={date} meal={opened.meal} onClose={onClose} />
    case 'saveMeal':
      return <SaveMealSheet meal={opened.meal} onClose={onClose} />
    case 'details':
    case 'entry':
      return null
  }
}
