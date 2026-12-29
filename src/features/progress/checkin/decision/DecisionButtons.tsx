'use client'
import type { ReactElement } from 'react'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import type { CheckinActions } from './checkinActions'
import type { DecisionToMake } from './decisionOf'

interface DecisionButtonsProps {
  energy: ReadyEnergy
  decision: DecisionToMake
  actions: CheckinActions
  isBusy: boolean
  /** no second tap while the first is on its way */
  act: (work: () => Promise<boolean>) => Promise<boolean>
}

export function DecisionButtons({ energy, decision, actions, isBusy, act }: DecisionButtonsProps): ReactElement {
  const { t, fmt } = useApp()
  const { now, next, isChange, switchesGoal } = decision
  const { verdict } = energy.advice

  const firstLabel = (): string => {
    if (switchesGoal) return t('progress.do.hold')
    if (isChange) return t('progress.do.use', { v: fmt.energyNum(next) })
    if (verdict === 'settling' || verdict === 'water') return t('progress.do.goOn')
    return t('progress.do.keep', { v: fmt.energyNum(next) })
  }
  async function accept(): Promise<void> {
    await act(() => (switchesGoal ? actions.hold(energy.goal) : actions.accept()))
  }

  return (
    <div className="mt-6 grid gap-2">
      <button type="button" className="btn primary" disabled={isBusy} onClick={() => void accept()}>
        {firstLabel()}
      </button>
      {isChange && now !== undefined && (
        <button type="button" className="btn plain" disabled={isBusy} onClick={() => void act(actions.skip)}>
          {t('progress.do.keep', { v: fmt.energyNum(now) })}
        </button>
      )}
    </div>
  )
}
