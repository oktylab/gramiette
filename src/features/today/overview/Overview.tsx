import type { ReactElement } from 'react'
import { DayPlate } from '@/components/food'
import type { Eaten } from '@/components/food/plate/eaten'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'

interface OverviewProps {
  /** nothing while it is still being read: the card is as high then as it is later */
  eaten: Eaten | null
  targets: MacroTargets | null
  /** kcal that this weekday has over the target or under it */
  delta: number
  /** a day of the past */
  isOver: boolean
  onOpen: () => void
}

// The answer of the day. It is equally high on every day and while it is read, for the line of days stands right under it:
// what only some days have, a button above all, does not belong here.
export function Overview({ eaten, targets, delta, isOver, onOpen }: OverviewProps): ReactElement {
  const { t } = useApp()
  return (
    <section className="field-in">
      <button type="button" className="ov-b" onClick={onOpen}>
        <span className="sr-only">{t('today.details')}</span>
        <DayPlate eaten={eaten} targets={targets} isOver={isOver}>
          {delta !== 0 && targets?.energy !== undefined && (
            <span className="ov-day">{t(delta > 0 ? 'today.status.high' : 'today.status.low')}</span>
          )}
        </DayPlate>
      </button>
    </section>
  )
}
