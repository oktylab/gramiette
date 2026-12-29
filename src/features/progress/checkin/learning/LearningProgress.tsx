'use client'
import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'

interface LearningProgressProps {
  basis: ReadyEnergy['basis']
}

export function LearningProgress({ basis }: LearningProgressProps): ReactElement {
  const { t, user } = useApp()
  const { needDays, needWeighIns } = energyConfig(user.settings.energyModel)
  return (
    <p className="num">
      {t('progress.learning', {
        d: basis.loggedDays,
        days: needDays,
        w: basis.weighIns,
        weighIns: needWeighIns,
      })}
    </p>
  )
}
