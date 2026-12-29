import type { ReactElement } from 'react'
import { sheetFoodFromEntry } from '@/components/food'
import type { DiaryDay } from '@/contracts/diary'
import type { MacroTargets } from '@/domain/targets'
import { FoodSheet } from '@/features/food'
import { useApp } from '@/page/app/useApp'
import { mealAt } from '@/rules/meals/mealTimes'
import { DayDetails } from './details/DayDetails'
import type { Opened } from './opened'
import { OpenedSheet } from './OpenedSheet'

interface TodaySheetsProps {
  date: string
  day: DiaryDay | undefined
  targets: MacroTargets | null
  opened: Opened | null
  onClose: () => void
}

export function TodaySheets({ date, day, targets, opened, onClose }: TodaySheetsProps): ReactElement {
  const { user } = useApp()
  const entry = opened?.is === 'entry' ? opened.entry : null
  return (
    <>
      {day && <DayDetails isOpen={opened?.is === 'details'} onClose={onClose} day={day} targets={targets} />}
      {opened && <OpenedSheet date={date} day={day} opened={opened} onClose={onClose} />}
      <FoodSheet
        open={!!entry}
        onClose={onClose}
        food={entry && sheetFoodFromEntry(entry)}
        entry={entry ?? undefined}
        date={date}
        meal={entry?.mealSlot ?? mealAt(user.settings)}
      />
    </>
  )
}
