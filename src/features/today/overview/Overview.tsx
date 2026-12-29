import Link from 'next/link'
import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import { todayLayout } from '@/config/todayLayout'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './eaten'
import { EatenAmount } from './EatenAmount'
import { headlineOf } from './headline'
import { OverviewExtras } from './OverviewExtras'
import { OverviewHeadline } from './OverviewHeadline'
import { OverviewMacros } from './OverviewMacros'

interface OverviewProps {
  eaten: Eaten
  targets: MacroTargets | null
  /** kcal that this weekday has over the target or under it */
  delta: number
  onOpen: () => void
}

export function Overview({ eaten, targets, delta, onOpen }: OverviewProps): ReactElement {
  const { t, fmt, user } = useApp()
  const kcal = eaten.totals.energy ?? 0
  const goal = targets?.energy
  const hasCalories = !todayLayout(user.settings.today).hidden.includes('calories')
  return (
    <section className="card ov">
      <button type="button" className="ov-b" onClick={onOpen}>
        <span className="sr-only">{t('today.details')}</span>
        {hasCalories && (
          <span className="ov-main">
            <OverviewHeadline headline={headlineOf(kcal, goal)} eaten={eaten} />
          </span>
        )}
        {hasCalories && goal !== undefined && (
          <>
            <Bar size="big" value={kcal} max={goal} label={t('nutrient.energy')} />
            <span className="ov-of num">
              <EatenAmount
                eaten={eaten}
                code="energy"
                show={fmt.energyNum}
                within={(v) => t('today.vOf', { v, goal: fmt.energyNum(goal) })}
              />
              {delta !== 0 && <span>{t(delta > 0 ? 'today.status.high' : 'today.status.low')}</span>}
            </span>
          </>
        )}
        <OverviewMacros eaten={eaten} targets={targets} />
        <OverviewExtras eaten={eaten} targets={targets} />
      </button>
      {!targets && (
        <Link href="/settings/plan" className="btn">
          {t('today.setTarget')}
        </Link>
      )}
    </section>
  )
}
