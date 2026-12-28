import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { burnBasis } from '@/rules/energy/burnBasis'

// What a burn rests on: "First estimate" with what the diary still needs, later "From your diary".
export function BurnBasis({ energy }: { energy: ReadyEnergy | null }): ReactElement {
  const { t, user } = useApp()
  const { needDays: days, needWeighIns: weighIns } = energyConfig(user.settings.energyModel)
  const basis = burnBasis(energy, { needDays: days, needWeighIns: weighIns })
  if (basis.isLearnt) return <span className="block">{t('burn.diary')}</span>
  return (
    <>
      <span className="block">{t('burn.first')}</span>
      <span className="num block">
        <span className="whitespace-nowrap">{`${t('burn.missing.days', { n: basis.loggedDays, of: days })},`}</span>{' '}
        <span className="whitespace-nowrap">{t('burn.missing.weighIns', { n: basis.weighIns, of: weighIns })}</span>
      </span>
    </>
  )
}
