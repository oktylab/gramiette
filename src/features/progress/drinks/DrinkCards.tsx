'use client'
import type { ReactElement } from 'react'
import { Empty } from '@/components/ui'
import { useHistory } from '@/features/progress/history/useHistory'
import { useRange } from '@/features/progress/range/useRange'
import { useApp } from '@/page/app/useApp'
import { DrinkCard } from './DrinkCard'
import { drinkCharts } from './drinkCharts'

export function DrinkCards(): ReactElement {
  const { user, t } = useApp()
  const { finished } = useRange()
  const charts = drinkCharts(useHistory(finished).days, user.unitSystem)
  if (!charts.length) return <Empty icon="cup" title={t('progress.drinks.none')} />
  return (
    <div className="cols even [&>:last-child:nth-child(odd)]:col-span-full">
      {charts.map((chart) => (
        <DrinkCard key={chart.id} chart={chart} />
      ))}
    </div>
  )
}
