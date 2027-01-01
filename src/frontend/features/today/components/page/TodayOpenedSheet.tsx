import type { ReactElement } from 'react'
import { useBodyWeights } from '@/frontend/hooks/body/useBodyWeights'
import { BodyWeighSheet } from '@/frontend/components/body/BodyWeighSheet'
import { weightOn } from '@/shared/calculations/body/weight'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { TodayDetailsSheet } from '@/frontend/features/today/components/day/TodayDetailsSheet'
import type { DiaryDay } from '@/shared/schemas/diary/diary'
import { uiEmojiMoves } from '@/frontend/services/ui/UiEmojiMoves'
import { todayWeightPlace } from '@/frontend/features/today/utils/todayWeightPlace'
import type { TodayOpened } from '@/frontend/features/today/schemas/todayOpened'
import { TodayCopyMealSheet } from '@/frontend/features/today/components/meals/TodayCopyMealSheet'
import { TodaySaveMealSheet } from '@/frontend/features/today/components/meals/TodaySaveMealSheet'
import { TodayDaySheet } from '@/frontend/features/today/components/day/TodayDaySheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayOpenedSheetProps {
  date: string
  day: DiaryDay | undefined
  targets: MacroTargets | null
  opened: TodayOpened
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayOpenedSheet({ date, day, targets, opened, onClose }: TodayOpenedSheetProps): ReactElement | null {
  const weights = useBodyWeights().items
  switch (opened.is) {
    case 'day':
      return day ? <TodayDaySheet day={day} onClose={onClose} /> : null
    case 'weigh':
      return (
        <BodyWeighSheet
          lastKg={weightOn(weights, date)}
          day={date}
          onClose={onClose}
          onSaved={(saved) => saved === date && uiEmojiMoves.begin(todayWeightPlace(saved))}
        />
      )
    case 'copyMeal':
      return <TodayCopyMealSheet date={date} meal={opened.meal} onClose={onClose} />
    case 'saveMeal':
      return <TodaySaveMealSheet meal={opened.meal} onClose={onClose} />
    case 'details':
      return day ? <TodayDetailsSheet isOpen onClose={onClose} day={day} targets={targets} /> : null
    case 'entry':
      return null
  }
}
