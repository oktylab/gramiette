import type { ReactElement } from 'react'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import { DayShare } from './DayShare'
import type { Eaten } from './eaten'
import { headlineOf } from './headline'
import { OverviewHeadline } from './OverviewHeadline'
import { OverviewMacros } from './OverviewMacros'
import { Plate } from './Plate'
import { arcsOf } from './ring/arcsOf'

interface OverviewProps {
  /** nothing while it is still being read: the card is as high then as it is later */
  eaten: Eaten | null
  targets: MacroTargets | null
  /** kcal that this weekday has over the target or under it */
  delta: number
  onOpen: () => void
}

// The answer of the day. It is equally high on every day and while it is read, for the line of days stands right under it:
// what only some days have, a button above all, does not belong here.
export function Overview({ eaten, targets, delta, onOpen }: OverviewProps): ReactElement {
  const { t, user } = useApp()
  const kcal = eaten?.totals.energy ?? 0
  const goal = targets?.energy
  return (
    <section className="field-in ov">
      <button type="button" className="ov-b" onClick={onOpen}>
        <span className="sr-only">{t('today.details')}</span>
        <Plate arcs={arcsOf(eaten, targets)}>
          {eaten && user.settings.showCalories && <OverviewHeadline headline={headlineOf(kcal, goal)} eaten={eaten} />}
          {eaten && !user.settings.showCalories && !!goal && <DayShare share={kcal / goal} />}
          {delta !== 0 && goal !== undefined && (
            <span className="ov-day">{t(delta > 0 ? 'today.status.high' : 'today.status.low')}</span>
          )}
        </Plate>
        <OverviewMacros eaten={eaten} targets={targets} />
      </button>
    </section>
  )
}
