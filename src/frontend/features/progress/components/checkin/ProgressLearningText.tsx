import type { ReactElement } from 'react'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressLearningTextProps {
  basis: ReadyEnergy['basis']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressLearningText({ basis }: ProgressLearningTextProps): ReactElement {
  const { t, user } = useApp()
  const { needDays, needWeighIns } = energyConfig(user.settings.energyModel)
  return (
    <p className="tabular-nums">
      {t('progress.learning', {
        d: basis.loggedDays,
        days: needDays,
        w: basis.weighIns,
        weighIns: needWeighIns,
      })}
    </p>
  )
}
