'use client'
import type { ReactElement } from 'react'
import { ErrorBox, Header, Skeleton } from '@/components/ui'
import { Periods } from '@/features/progress/Periods'
import { useHistory } from '@/features/progress/useHistory'
import { useApp } from '@/page/app/useApp'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { DrinkCard } from './DrinkCard'
import { drinkCharts } from './drinkCharts'

const PERIODS = ['30', '90', '365'] as const

export function DrinksScreen(): ReactElement {
  const { t, user } = useApp()
  const [period, setPeriod] = useStoredChoice('app-drinks-period', PERIODS, '30')
  const { data, error, reload } = useHistory(Number(period))
  const charts = data ? drinkCharts(data.days, user.unitSystem) : []
  return (
    <>
      <Header title={t('progress.drinks')} back={{ label: t('tab.progress'), to: '/progress' }} />
      <Periods value={period} onChange={setPeriod} options={PERIODS} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
      {!data && !error && <Skeleton height={320} />}
      <div className="cols even [&>:last-child:nth-child(odd)]:col-span-full">
        {charts.map((chart) => (
          <DrinkCard key={chart.id} chart={chart} />
        ))}
      </div>
    </>
  )
}
