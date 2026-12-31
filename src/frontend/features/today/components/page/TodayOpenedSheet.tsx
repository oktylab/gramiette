import type { ReactElement } from 'react'
import { useBodyWeights } from '@/frontend/hooks/body/useBodyWeights'
import { BodyWeighSheet } from '@/frontend/components/body/BodyWeighSheet'
import { weightOn } from '@/shared/calculations/body/weight'
import type { DiaryDay } from '@/shared/schemas/diary/diary'
import type { TodayOpened } from '@/frontend/features/today/schemas/todayOpened'
import { TodayCopyMealSheet } from '@/frontend/features/today/components/meals/TodayCopyMealSheet'
import { TodaySaveMealSheet } from '@/frontend/features/today/components/meals/TodaySaveMealSheet'
import { TodayDaySheet } from '@/frontend/features/today/components/day/TodayDaySheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayOpenedSheetProps {
  date: string
  day: DiaryDay | undefined
  opened: TodayOpened
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayOpenedSheet({ date, day, opened, onClose }: TodayOpenedSheetProps): ReactElement | null {
  const weights = useBodyWeights().items
  switch (opened.is) {
    case 'day':
      return day ? <TodayDaySheet day={day} onClose={onClose} /> : null
    case 'weigh':
      return <BodyWeighSheet lastKg={weightOn(weights, date)} day={date} onClose={onClose} />
    case 'copyMeal':
      return <TodayCopyMealSheet date={date} meal={opened.meal} onClose={onClose} />
    case 'saveMeal':
      return <TodaySaveMealSheet meal={opened.meal} onClose={onClose} />
    case 'details':
    case 'entry':
      return null
  }
}
