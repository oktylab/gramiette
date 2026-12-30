import type { ReactElement } from 'react'
import { DayPlate } from '@/components/nutrients/plate/DayPlate'
import type { Eaten } from '@/components/nutrients/eaten'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'

interface OverviewProps {
  eaten: Eaten
  targets: MacroTargets | null
  delta: number
  isOver: boolean
  onOpen: () => void
}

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
