import type { ReactElement } from 'react'
import { useWeights } from '@/components/body/useWeights'
import { WeighSheet } from '@/components/body/WeighSheet'
import { weightBefore } from '@/components/body/weightBefore'
import type { DiaryDay } from '@/contracts/diary'
import type { Opened } from '@/features/today/day/opened'
import { CopyMealSheet } from '@/features/today/meals/CopyMealSheet'
import { SaveMealSheet } from '@/features/today/meals/SaveMealSheet'
import { DaySheet } from '@/features/today/note/DaySheet'

interface OpenedSheetProps {
  date: string
  day: DiaryDay | undefined
  opened: Opened
  onClose: () => void
}

export function OpenedSheet({ date, day, opened, onClose }: OpenedSheetProps): ReactElement | null {
  const weights = useWeights().items
  switch (opened.is) {
    case 'day':
      return day ? <DaySheet day={day} onClose={onClose} /> : null
    case 'weigh':
      return <WeighSheet lastKg={weightBefore(weights, date)} day={date} onClose={onClose} />
    case 'copyMeal':
      return <CopyMealSheet date={date} meal={opened.meal} onClose={onClose} />
    case 'saveMeal':
      return <SaveMealSheet meal={opened.meal} onClose={onClose} />
    case 'details':
    case 'entry':
      return null
  }
}
