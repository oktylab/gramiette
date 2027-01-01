import type { ReactElement } from 'react'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { burnBasis } from '@/frontend/utils/energy/energyBurnBasis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface EnergyBurnBasisProps {
  energy: ReadyEnergy | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function EnergyBurnBasis({ energy }: EnergyBurnBasisProps): ReactElement {
  const { t, user } = useApp()
  const { needDays: days, needWeighIns: weighIns } = energyConfig(user.settings.energyModel)
  const basis = burnBasis(energy, { needDays: days, needWeighIns: weighIns })
  if (basis.isLearnt) return <span className="block">{t('burn.diary')}</span>
  return (
    <>
      <span className="block">{t('burn.first')}</span>
      <span className="block tabular-nums">
        <span className="whitespace-nowrap">{`${t('burn.missing.days', { n: basis.loggedDays, of: days })},`}</span>{' '}
        <span className="whitespace-nowrap">{t('burn.missing.weighIns', { n: basis.weighIns, of: weighIns })}</span>
      </span>
    </>
  )
}
