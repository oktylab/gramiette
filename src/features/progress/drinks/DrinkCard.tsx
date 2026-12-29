'use client'
import type { ReactElement } from 'react'
import { mean } from '@/components/charts'
import { Card } from '@/components/ui'
import { Amounts } from '@/features/progress/Amounts'
import { useApp } from '@/page/app/useApp'
import type { DrinkChart } from './drinkCharts'

interface DrinkCardProps {
  chart: DrinkChart
}

export function DrinkCard({ chart }: DrinkCardProps): ReactElement {
  const { t, fmt } = useApp()
  const average = mean(chart.days.map((day) => day.value))
  const title = t(`progress.${chart.id}`)
  return (
    <Card title={title}>
      {average === null && <p className="small muted mb-4">{t('progress.finished')}</p>}
      {average !== null && (
        <div className="fig mb-4">
          {fmt.num(average, chart.digits)}
          <small>{t('progress.perDay', { unit: chart.unit })}</small>
        </div>
      )}
      <Amounts label={title} days={chart.days} unit={chart.unit} goal={chart.goal} height={130} />
    </Card>
  )
}
