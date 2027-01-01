import type { ReactElement } from 'react'
import { UiInfoButton } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { Reading } from '@/shared/schemas/body/readings'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { ProgressWeightLine } from '@/frontend/features/progress/utils/charts/progressWeightChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressWeightInfoButtonProps {
  energy: ReadyEnergy
  chart: ProgressWeightLine
  last: Reading
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressWeightInfoButton({ energy, chart, last }: ProgressWeightInfoButtonProps): ReactElement | null {
  const { t, fmt } = useApp()
  const latest = energy.points.at(-1)
  if (!latest) return null
  const scaleKey = last.date === energy.today ? 'progress.scale.today' : 'progress.scale.last'
  const aheadKey = energy.forecast.asNow ? 'progress.ahead.now.info' : 'progress.ahead.plan.info'
  return (
    <UiInfoButton title={t('progress.trend')} wiki="water-weight" more={t('common.readMore')}>
      <p>{t('progress.trend.info', { sd: fmt.weight(latest.trendSd) })}</p>
      {chart.ahead.length > 0 && <p>{t(aheadKey)}</p>}
      <p>{t(scaleKey, { v: fmt.weight(last.value) })}</p>
    </UiInfoButton>
  )
}
