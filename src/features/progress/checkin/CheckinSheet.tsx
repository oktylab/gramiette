'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import { useHistory } from '@/features/progress/data/useHistory'
import { nextWords } from '@/features/progress/nextWords'
import { lastDays } from '@/features/progress/range/range'
import { verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'
import { checkinActions } from './decision/checkinActions'
import { CheckinFoot } from './decision/CheckinFoot'
import { decisionOf } from './decision/decisionOf'
import { MathsLink } from './MathsLink'
import { LearningProgress } from './learning/LearningProgress'
import { Levels } from './levels/Levels'
import { LowDays } from './pause/LowDays'
import { Pause } from './pause/Pause'
import { reasons } from './reasons'

interface CheckinSheetProps {
  energy: ReadyEnergy
  onClose: () => void
}

// The check-in, over the page that asked for it: what to do and why, what it rests on, and the answer at the end.
export function CheckinSheet({ energy, onClose }: CheckinSheetProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { window } = energyConfig(user.settings.energyModel)
  const { data: history } = useHistory(lastDays(window, addDays(energy.today, -1)))
  const actions = checkinActions(t)
  const isLearning = energy.advice.verdict === 'learning' && !energy.break
  // the day of the next one only once this one asks nothing
  const next = decisionOf(energy).isOpen ? null : nextWords(energy, t, fmt, user)
  return (
    <Sheet open onClose={onClose} title={verdictTitle(energy, t)}>
      <div className="checkin-why">
        {isLearning && <LearningProgress basis={energy.basis} />}
        {history && reasons(energy, history.days, { t, fmt, user }).map((reason) => <p key={reason}>{reason}</p>)}
        {next && <p>{next}</p>}
      </div>
      {!isLearning && <Levels energy={energy} />}
      <LowDays days={energy.lowDays} onMark={actions.markDay} />
      <Pause energy={energy} onStart={actions.pause} />
      <MathsLink />
      <CheckinFoot energy={energy} actions={actions} onClose={onClose} />
    </Sheet>
  )
}
