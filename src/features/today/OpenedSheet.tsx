import type { ReactElement } from 'react'
import type { DiaryDay } from '@/contracts/diary'
import { CopyMealSheet } from './CopyMealSheet'
import { DaySheet } from './DaySheet'
import { EditScreen } from './edit/EditScreen'
import type { Opened } from './opened'
import { SaveMealSheet } from './SaveMealSheet'

interface Props {
  date: string
  day: DiaryDay | undefined
  opened: Opened
  onClose: () => void
}

// The details and a food have a sheet of their own that stays, so that they can keep what was chosen in them.
export function OpenedSheet({ date, day, opened, onClose }: Props): ReactElement | null {
  switch (opened.is) {
    case 'day':
      return day ? <DaySheet date={date} info={day.day} onClose={onClose} /> : null
    case 'edit':
      return <EditScreen onClose={onClose} />
    case 'copyMeal':
      return <CopyMealSheet date={date} meal={opened.meal} onClose={onClose} />
    case 'saveMeal':
      return <SaveMealSheet meal={opened.meal} onClose={onClose} />
    case 'details':
    case 'entry':
      return null
  }
}
