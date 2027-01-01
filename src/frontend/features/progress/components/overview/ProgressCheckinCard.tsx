import type { ReactElement } from 'react'
import { UiAnswer, UiButton } from '@/frontend/components/ui'
import { verdictReason, verdictTitle } from '@/frontend/utils/energy/energyVerdict'
import { useBodyEnergy } from '@/frontend/hooks/body/useBodyEnergy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { progressCheckinLine } from '@/frontend/features/progress/utils/checkin/progressCheckinLine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressCheckinCardProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressCheckinCard(_props: ProgressCheckinCardProps): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useBodyEnergy()
  if (!energy.ready)
    return (
      <UiAnswer title={t('progress.start')}>
        <UiButton look="primary" href="/welcome?from=settings">
          {t('progress.facts')}
        </UiButton>
      </UiAnswer>
    )
  const isYoung = energy.advice.verdict === 'learning' && !energy.due && !energy.lowDays.length
  return (
    <UiAnswer
      title={verdictTitle(energy, t)}
      text={verdictReason(energy, t, fmt, user)}
      line={progressCheckinLine(energy, t, fmt, user)}
      href={energy.due || isYoung ? undefined : '/progress/checkin'}
    >
      {energy.due && (
        <UiButton look="primary" href="/progress/checkin">
          {t('progress.checkin.open')}
        </UiButton>
      )}
    </UiAnswer>
  )
}
