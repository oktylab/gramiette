import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import { useHistory } from '@/features/progress/data/useHistory'
import { nextWords } from '@/features/progress/nextWords'
import { lastDays } from '@/features/progress/range/range'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { checkinActions } from './decision/checkinActions'
import { CheckinFoot } from './decision/CheckinFoot'
import { decisionOf } from './decision/decisionOf'
import { MathsLink } from './MathsLink'
import { LearningProgress } from './learning/LearningProgress'
import { Levels } from './levels/Levels'
import { LowDays } from './pause/LowDays'
import { Pause } from './pause/Pause'
import { reasons } from './reasons'

// The same once there is an estimate.
export function CheckinView({ energy }: { energy: ReadyEnergy }): ReactElement {
  const { t, fmt, user } = useApp()
  const { window } = energyConfig(user.settings.energyModel)
  const { data: history, error } = useHistory(lastDays(window, addDays(energy.today, -1)))
  const router = useRouter()
  const actions = checkinActions(t)
  const isLearning = energy.advice.verdict === 'learning' && !energy.break
  // the day of the next one only once this one asks nothing
  const next = decisionOf(energy).isOpen ? null : nextWords(energy, t, fmt, user)
  // all of it at once: what came later would push down the rest
  if (!history && !error) return <Skeleton height={320} />
  return (
    <>
      <div className="checkin-why">
        {isLearning && <LearningProgress basis={energy.basis} />}
        {history && reasons(energy, history.days, { t, fmt, user }).map((reason) => <p key={reason}>{reason}</p>)}
        {next && <p>{next}</p>}
      </div>
      {!isLearning && <Levels energy={energy} />}
      <LowDays days={energy.lowDays} onMark={actions.markDay} />
      <Pause energy={energy} onStart={actions.pause} />
      <MathsLink />
      <CheckinFoot energy={energy} actions={actions} onClose={() => goBack(router, '/progress')} />
    </>
  )
}
