'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { Empty, ErrorBox, Header, Skeleton } from '@/components/ui'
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
  const charts = drinkCharts(data?.days ?? [], user.unitSystem)
  const hasNothing = data && !charts.length
  const logFood = (
    <Link className="btn primary" href="/add">
      {t('progress.logFood')}
    </Link>
  )
  return (
    <>
      <Header title={t('progress.drinks')} back={{ label: t('tab.progress'), to: '/progress' }} />
      <Periods value={period} onChange={setPeriod} options={PERIODS} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
      {!data && !error && <Skeleton height={320} />}
      {hasNothing && <Empty icon="glass" title={t('progress.notYet')} action={logFood} />}
      <div className="cols even [&>:last-child:nth-child(odd)]:col-span-full">
        {charts.map((chart) => (
          <DrinkCard key={chart.id} chart={chart} />
        ))}
      </div>
    </>
  )
}
