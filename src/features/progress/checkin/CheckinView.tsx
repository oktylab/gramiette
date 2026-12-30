import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import { useHistory } from '@/features/progress/history/useHistory'
import { Levels } from '@/features/progress/level/Levels'
import { lastDays } from '@/features/progress/range/range'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { checkinActions, decisionOf } from './checkinActions'
import { CheckinFoot } from './CheckinFoot'
import { LearningProgress } from './LearningProgress'
import { LowDays } from './LowDays'
import { MathsLink } from './MathsLink'
import { nextWords } from './nextCheckIn'
import { reasons } from './reasons'

export function CheckinView({ energy }: { energy: ReadyEnergy }): ReactElement {
  const { t, fmt, user } = useApp()
  const { window } = energyConfig(user.settings.energyModel)
  const { days } = useHistory(lastDays(window, addDays(energy.today, -1)))
  const actions = checkinActions(t)
  const isLearning = energy.advice.verdict === 'learning'
  const next = decisionOf(energy).isOpen ? null : nextWords(energy, t, fmt, user)
  return (
    <>
      <div className="checkin-why">
        {isLearning && <LearningProgress basis={energy.basis} />}
        {reasons(energy, days, { t, fmt, user }).map((reason) => (
          <p key={reason}>{reason}</p>
        ))}
        {next && <p>{next}</p>}
      </div>
      {!isLearning && <Levels energy={energy} />}
      <LowDays days={energy.lowDays} onMark={actions.markDay} />
      <MathsLink />
      <CheckinFoot energy={energy} actions={actions} onClose={() => goBack('/progress')} />
    </>
  )
}
