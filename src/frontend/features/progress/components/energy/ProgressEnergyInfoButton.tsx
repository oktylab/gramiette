import type { ReactElement } from 'react'
import { UiInfoButton } from '@/frontend/components/ui'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { round10 } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { burnBasis } from '@/frontend/utils/energy/energyBurnBasis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressEnergyInfoButtonProps {
  energy: ReadyEnergy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressEnergyInfoButton({ energy }: ProgressEnergyInfoButtonProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { needDays, needWeighIns } = energyConfig(user.settings.energyModel)
  const { isLearnt, loggedDays, weighIns } = burnBasis(energy, { needDays, needWeighIns })
  const sureKey = isLearnt ? 'progress.burn.learnt' : 'progress.burn.guess'
  return (
    <UiInfoButton title={t('progress.energy')} wiki="how-burn-is-estimated" more={t('common.readMore')}>
      <p>{t('progress.energy.info')}</p>
      <p>{t(sureKey, { sd: fmt.energyNum(round10(energy.burn.doubt)) })}</p>
      {!isLearnt && (
        <p>
          {t('burn.missing.days', { n: loggedDays, of: needDays })},{' '}
          {t('burn.missing.weighIns', { n: weighIns, of: needWeighIns })}
        </p>
      )}
    </UiInfoButton>
  )
}
