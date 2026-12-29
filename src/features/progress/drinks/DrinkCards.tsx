'use client'
import type { ReactElement } from 'react'
import { Empty, ErrorBox, Skeleton } from '@/components/ui'
import type { Span } from '@/features/progress/range/range'
import { useHistory } from '@/features/progress/data/useHistory'
import { useApp } from '@/page/app/useApp'
import { DrinkCard } from './DrinkCard'
import { drinkCharts } from './drinkCharts'

export function DrinkCards({ days }: { days: Span }): ReactElement {
  const { t, user } = useApp()
  const { data, error, reload } = useHistory(days)
  const charts = data ? drinkCharts(data.days, user.unitSystem) : []
  return (
    <>
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
      {!data && !error && <Skeleton height={320} />}
      {data && !charts.length && <Empty icon="cup" title={t('progress.drinks.none')} />}
      <div className="cols even [&>:last-child:nth-child(odd)]:col-span-full">
        {charts.map((chart) => (
          <DrinkCard key={chart.id} chart={chart} />
        ))}
      </div>
    </>
  )
}
