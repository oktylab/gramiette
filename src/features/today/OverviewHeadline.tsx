import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './eaten'
import { EatenAmount } from './EatenAmount'
import type { Headline } from './headline'

// The one number that matters: what is left, or without a target what was eaten.
export function OverviewHeadline({ headline, eaten }: { headline: Headline; eaten: Eaten }): ReactElement {
  const { t, fmt } = useApp()
  const { shows, kcal, isOnTarget } = headline
  const isSum = shows === 'eaten' || shows === 'planned'
  if (isOnTarget) return <span className="ov-n">{t('today.onTarget')}</span>
  return (
    <span className="ov-n num">
      {isSum ? <EatenAmount eaten={eaten} code="energy" show={fmt.energyNum} /> : fmt.energyNum(kcal)}
      <small>{t(`today.${shows}`, { unit: fmt.energyUnit })}</small>
    </span>
  )
}
