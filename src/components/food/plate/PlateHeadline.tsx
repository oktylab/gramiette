import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './eaten'
import { EatenAmount } from './EatenAmount'
import type { Headline } from './headline'

// The one number that matters: how far the target is, or without one what was eaten.
export function PlateHeadline({ headline, eaten }: { headline: Headline; eaten: Eaten }): ReactElement {
  const { t, fmt } = useApp()
  const { shows, kcal, isOnTarget } = headline
  const isSum = shows === 'eaten'
  if (isOnTarget) return <span className="plate-n said">{t('today.onTarget')}</span>
  return (
    <span className="plate-n num">
      {isSum ? <EatenAmount eaten={eaten} code="energy" show={fmt.energyNum} /> : fmt.energyNum(kcal)}
      <small>{t(`today.${shows}`, { unit: fmt.energyUnit })}</small>
    </span>
  )
}
