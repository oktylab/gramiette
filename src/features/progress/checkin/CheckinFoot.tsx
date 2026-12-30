'use client'
import { type ReactElement, useState } from 'react'
import { SheetFoot } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { type CheckinActions, decisionOf } from './checkinActions'
import { LearningFoot } from './LearningFoot'

interface CheckinFootProps {
  energy: ReadyEnergy
  actions: CheckinActions
  onClose: () => void
}

export function CheckinFoot({ energy, actions, onClose }: CheckinFootProps): ReactElement | null {
  const { t, fmt } = useApp()
  const [isBusy, setBusy] = useState(false)
  const { now, next, isChange, isOpen, switchesGoal } = decisionOf(energy)
  const { verdict } = energy.advice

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
