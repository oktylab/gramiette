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
import { TakenSection } from './TakenSection'

const PERIODS = ['30', '90', '365'] as const

export function IntakeScreen(): ReactElement {
  const { t, user } = useApp()
  const [period, setPeriod] = useStoredChoice('app-intake-period', PERIODS, '30')
  const { data, error, reload } = useHistory(Number(period))
  const charts = drinkCharts(data?.days ?? [], user.unitSystem)
  const products = data?.supplements ?? []
  const hasNothing = data && !charts.length && !products.length
  const logFood = (
    <Link className="btn primary" href="/add">
      {t('progress.logFood')}
    </Link>
  )
  return (
    <>
      <Header title={t('progress.intake')} back={{ label: t('tab.progress'), to: '/progress' }} />
      <Periods value={period} onChange={setPeriod} options={PERIODS} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
      {!data && !error && <Skeleton height={320} />}
      {hasNothing && <Empty icon="glass" title={t('progress.notYet')} action={logFood} />}
      <div className="cols even">
        <div className="col">
          {charts.map((chart) => (
            <DrinkCard key={chart.id} chart={chart} />
          ))}
        </div>
        {products.length > 0 && (
          <div className="col under">
            <TakenSection products={products} />
          </div>
        )}
      </div>
    </>
  )
}
