import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { ReactElement } from 'react'
import { sheetFoodFromEntry } from '@/frontend/utils/foods/foodSheetFood'
import type { DiaryDay } from '@/shared/schemas/diary/diary'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import type { TodayOpened } from '@/frontend/features/today/schemas/todayOpened'
import { TodayDetailsSheet } from '@/frontend/features/today/components/day/TodayDetailsSheet'
import { useApp } from '@/frontend/hooks/app/useApp'
import { mealAt } from '@/frontend/utils/foods/foodMealTimes'
import { TodayOpenedSheet } from './TodayOpenedSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodaySheetsProps {
  date: string
  day: DiaryDay | undefined
  targets: MacroTargets | null
  opened: TodayOpened | null
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodaySheets({ date, day, targets, opened, onClose }: TodaySheetsProps): ReactElement {
  const { user } = useApp()
  const entry = opened?.is === 'entry' ? opened.entry : null
  return (
    <>
      {day && <TodayDetailsSheet isOpen={opened?.is === 'details'} onClose={onClose} day={day} targets={targets} />}
      {opened && <TodayOpenedSheet date={date} day={day} opened={opened} onClose={onClose} />}
      <FoodSheet
        isOpen={!!entry}
        onClose={onClose}
        food={entry && sheetFoodFromEntry(entry)}
        entry={entry ?? undefined}
        date={date}
        meal={entry?.mealSlot ?? mealAt(user.settings)}
      />
    </>
  )
}
