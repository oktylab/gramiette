import type { ReactElement } from 'react'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import { UiRowText, UiPanel, UiRowFrame, UiRowPart } from '@/frontend/components/ui'
import { periodName } from '@/frontend/features/progress/utils/range/progressPeriodName'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { HistoryAverage } from '@/shared/schemas/diary/history'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAverageListProps {
  averages: HistoryAverage[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAverageList({ averages }: ProgressAverageListProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <UiPanel>
      {[...averages].reverse().map((average) => (
        <UiRowFrame key={average.period}>
          <UiRowText
            title={periodName(average.period, t, fmt)}
            subtitle={t('progress.days', { n: average.loggedDays, of: average.days })}
          />
          <UiRowPart look="value">
            {average.average.energy !== undefined && (
              <NutrientLeastText text={fmt.energy(average.average.energy)} isLeast={average.incompleteDays > 0} />
            )}
          </UiRowPart>
        </UiRowFrame>
      ))}
    </UiPanel>
  )
}
