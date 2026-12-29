'use client'
import { type ReactElement, useState } from 'react'
import type { ReadyEnergy } from '@/contracts/energy'
import { nextCheckIn } from '@/features/progress/data/checkInDays'
import { dayAhead } from '@/features/progress/dateWords'
import { verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'
import type { CheckinActions } from './checkinActions'
import { DecisionButtons } from './DecisionButtons'
import { decisionOf } from './decisionOf'
import { LearningButton } from '@/features/progress/checkin/learning/LearningButton'
import { LearningProgress } from '@/features/progress/checkin/learning/LearningProgress'
import { NewTargets } from './NewTargets'

interface DecisionProps {
  energy: ReadyEnergy
  actions: CheckinActions
}

// The answer first, what would change, and one filled button. The reason waits behind a tap.
export function Decision({ energy, actions }: DecisionProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [isBusy, setBusy] = useState(false)
  const decision = decisionOf(energy)
  const isLearning = energy.advice.verdict === 'learning' && !energy.break
  const next = nextCheckIn(energy, user)
  const isWaiting = !decision.isOpen && !energy.break && !isLearning && next !== null && next > energy.today

  async function act(work: () => Promise<boolean>): Promise<boolean> {
    setBusy(true)
    const isDone = await work()
    setBusy(false)
    return isDone
  }

  return (
    <section className="card decision">
      <h2>{verdictTitle(energy, t)}</h2>
      {energy.break && <p>{t('progress.pause.until', { date: dayAhead(energy.break.until, energy.today, fmt) })}</p>}
      {isLearning && <LearningProgress basis={energy.basis} />}
      {decision.isOpen && decision.isChange && (
        <NewTargets now={decision.now} proposed={energy.proposed} next={decision.next} />
      )}
      {decision.isOpen && (
        <DecisionButtons energy={energy} decision={decision} actions={actions} isBusy={isBusy} act={act} />
      )}
      {isLearning && <LearningButton energy={energy} />}
      {energy.break && (
        <button type="button" className="btn mt-6" disabled={isBusy} onClick={() => void act(actions.endPause)}>
          {t('progress.pause.end')}
        </button>
      )}
      {isWaiting && <p>{t('progress.next', { date: dayAhead(next, energy.today, fmt) })}</p>}
    </section>
  )
}
