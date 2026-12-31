import type { ReactElement } from 'react'
import type { DiaryDay } from '@/shared/schemas/diary/diary'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { UiSheet, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { nutrientTarget } from '@/frontend/utils/nutrients/nutrientTarget'
import { todayDetailRows } from '@/frontend/features/today/utils/todayDetailRows'
import { TodayDetailRow } from './TodayDetailRow'
import { TodayProteinPerMeal } from './TodayProteinPerMeal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDetailsSheetProps {
  isOpen: boolean
  onClose: () => void
  day: DiaryDay
  targets: MacroTargets | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDetailsSheet({ isOpen, onClose, day, targets }: TodayDetailsSheetProps): ReactElement {
  const { t, user } = useApp()
  const eaten = day.totals
  const { overview, showMicronutrients } = user.settings
  const codes = todayDetailRows({ totals: eaten.totals, targets, overview, showMicronutrients })
  return (
    <UiSheet isOpen={isOpen} onClose={onClose} title={t('today.details')}>
      <div>
        {codes.map((code) => (
          <TodayDetailRow
            key={code}
            name={t(`nutrient.${code}`)}
            code={code}
            eaten={eaten}
            goal={nutrientTarget(targets, code)}
          />
        ))}
      </div>
      <TodayProteinPerMeal meals={day.meals} />
      <UiButton space={6} href={`/nutrients?date=${day.date}`} onClick={onClose}>
        {t('today.details.more')}
      </UiButton>
    </UiSheet>
  )
}
