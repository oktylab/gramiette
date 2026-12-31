import type { ReactElement } from 'react'
import { meanKnown } from '@/frontend/features/progress/utils/charts/progressValues'
import { UiCard, UiFigure } from '@/frontend/components/ui'
import { ProgressAmountsChart } from '@/frontend/features/progress/components/drinks/ProgressAmountsChart'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { ProgressDrinkChart } from '@/frontend/features/progress/utils/charts/progressDrinkCharts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressDrinkCardProps {
  chart: ProgressDrinkChart
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressDrinkCard({ chart }: ProgressDrinkCardProps): ReactElement {
  const { t, fmt } = useApp()
  const average = meanKnown(chart.days.map((day) => day.value)) ?? 0
  const title = t(`progress.${chart.id}`)
  return (
    <UiCard title={title}>
      <UiFigure as={<div className="mb-16" />} unit={t('common.perDay', { unit: chart.unit })}>
        {fmt.num(average, chart.digits)}
      </UiFigure>
      <ProgressAmountsChart label={title} days={chart.days} unit={chart.unit} goal={chart.goal} height={130} />
    </UiCard>
  )
}
