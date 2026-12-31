import type { ReactElement } from 'react'
import { UiColumns, UiEmpty } from '@/frontend/components/ui'
import { useProgressHistory } from '@/frontend/features/progress/hooks/useProgressHistory'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressDrinkCard } from './ProgressDrinkCard'
import { progressDrinkCharts } from '@/frontend/features/progress/utils/charts/progressDrinkCharts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressDrinkCardsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressDrinkCards(_props: ProgressDrinkCardsProps): ReactElement {
  const { user, t } = useApp()
  const { finished } = useProgressRange()
  const charts = progressDrinkCharts(useProgressHistory(finished).days, user.unitSystem)
  if (!charts.length) return <UiEmpty icon="cup" title={t('progress.drinks.none')} />
  return (
    <UiColumns look="even" as={<div className="*:last:odd:col-span-full" />}>
      {charts.map((chart) => (
        <ProgressDrinkCard key={chart.id} chart={chart} />
      ))}
    </UiColumns>
  )
}
