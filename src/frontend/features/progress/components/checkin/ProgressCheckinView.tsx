import { UiRow, UiSection } from '@/frontend/components/ui'
import type { ReactElement } from 'react'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { addDays } from '@/shared/utils/days'
import { useProgressHistory } from '@/frontend/features/progress/hooks/useProgressHistory'
import { ProgressLevelsCard } from '@/frontend/features/progress/components/checkin/ProgressLevelsCard'
import { lastDays } from '@/frontend/features/progress/utils/range/progressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { progressDecision } from '@/frontend/features/progress/utils/checkin/progressDecision'
import { ProgressCheckinFoot } from './ProgressCheckinFoot'
import { ProgressLearningText } from './ProgressLearningText'
import { ProgressLowDays } from './ProgressLowDays'
import { progressNextCheckIn } from '@/frontend/features/progress/utils/checkin/progressNextCheckIn'
import { progressReasons } from '@/frontend/features/progress/utils/checkin/progressReasons'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressCheckinViewProps {
  energy: ReadyEnergy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressCheckinView({ energy }: ProgressCheckinViewProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { window } = energyConfig(user.settings.energyModel)
  const { days } = useProgressHistory(lastDays(window, addDays(energy.today, -1)))
  const isLearning = energy.advice.verdict === 'learning'
  const next = progressDecision(energy).isOpen ? null : progressNextCheckIn(energy, t, fmt, user)
  return (
    <>
      <div className="mb-18 grid gap-4 text-pretty text-label-2">
        {isLearning && <ProgressLearningText basis={energy.basis} />}
        {progressReasons(energy, days, { t, fmt, user }).map((reason) => (
          <p key={reason}>{reason}</p>
        ))}
        {next && <p>{next}</p>}
      </div>
      {!isLearning && <ProgressLevelsCard energy={energy} />}
      <ProgressLowDays days={energy.lowDays} />
      <UiSection>
        <UiRow title={t('progress.maths')} hasChevron href="/settings/how" />
      </UiSection>
      <ProgressCheckinFoot energy={energy} onClose={() => goBack('/progress')} />
    </>
  )
}
