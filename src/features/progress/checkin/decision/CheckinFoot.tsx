'use client'
import { type ReactElement, useState } from 'react'
import { SheetFoot } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { LearningFoot } from '@/features/progress/checkin/learning/LearningFoot'
import { useApp } from '@/page/app/useApp'
import type { CheckinActions } from './checkinActions'
import { decisionOf } from './decisionOf'

interface CheckinFootProps {
  energy: ReadyEnergy
  actions: CheckinActions
  onClose: () => void
}

// The answers to the sheet, which it closes with; none while there is nothing to answer.
export function CheckinFoot({ energy, actions, onClose }: CheckinFootProps): ReactElement | null {
  const { t, fmt } = useApp()
  const [isBusy, setBusy] = useState(false)
  const { now, next, isChange, isOpen, switchesGoal } = decisionOf(energy)
  const { verdict } = energy.advice

  // no second tap while the first is on its way
  async function act(work: () => Promise<boolean>): Promise<void> {
    setBusy(true)
    const isDone = await work()
    setBusy(false)
    if (isDone) onClose()
  }
  const firstLabel = (): string => {
    if (switchesGoal) return t('progress.do.hold')
    if (isChange) return t('progress.do.use', { v: fmt.energyNum(next) })
    if (verdict === 'settling' || verdict === 'water') return t('progress.do.goOn')
    return t('progress.do.keep', { v: fmt.energyNum(next) })
  }

  if (energy.break)
    return <SheetFoot label={t('progress.pause.end')} isOff={isBusy} onGo={() => act(actions.endPause)} />
  if (verdict === 'learning') return <LearningFoot energy={energy} onClose={onClose} />
  if (!isOpen) return null
  return (
    <SheetFoot
      label={firstLabel()}
      isOff={isBusy}
      onGo={() => act(() => (switchesGoal ? actions.hold(energy.goal) : actions.accept()))}
    >
      {isChange && now !== undefined && (
        <button type="button" className="btn" disabled={isBusy} onClick={() => void act(actions.skip)}>
          {t('progress.do.keep', { v: fmt.energyNum(now) })}
        </button>
      )}
    </SheetFoot>
  )
}
