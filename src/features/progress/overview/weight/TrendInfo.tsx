'use client'
import type { ReactElement } from 'react'
import { Info } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'

interface TrendInfoProps {
  energy: ReadyEnergy | null
}

export function TrendInfo({ energy }: TrendInfoProps): ReactElement | null {
  const { t, fmt } = useApp()
  const latest = energy?.points.at(-1)
  if (!latest) return null
  return (
    <Info title={t('progress.trend')} wiki="water-weight" more={t('wiki.readMore')}>
      {t('progress.trend.info', { sd: fmt.weight(latest.trendSd) })}
    </Info>
  )
}
