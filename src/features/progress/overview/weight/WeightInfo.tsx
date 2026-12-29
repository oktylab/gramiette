'use client'
import type { ReactElement } from 'react'
import { Info } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Reading } from '@/contracts/readings'
import { useApp } from '@/page/app/useApp'
import type { WeightChart } from './weightChart'

interface WeightInfoProps {
  energy: ReadyEnergy
  chart: WeightChart
  last: Reading
}

// What the number is, what the scale said, and what the lines are.
export function WeightInfo({ energy, chart, last }: WeightInfoProps): ReactElement | null {
  const { t, fmt } = useApp()
  const latest = energy.points.at(-1)
  if (!latest) return null
  const scaleKey = last.date === energy.today ? 'progress.scale.today' : 'progress.scale.last'
  const aheadKey = energy.forecast.asNow ? 'progress.ahead.now.info' : 'progress.ahead.plan.info'
  return (
    <Info title={t('progress.trend')} wiki="water-weight" more={t('wiki.readMore')}>
      <p>{t('progress.trend.info', { sd: fmt.weight(latest.trendSd) })}</p>
      {chart.ahead.length > 0 && <p>{t(aheadKey)}</p>}
      <p>{t(scaleKey, { v: fmt.weight(last.value) })}</p>
    </Info>
  )
}
