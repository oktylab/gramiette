'use client'
import type { ReactElement } from 'react'
import { Info } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { burnBasis } from '@/rules/energy/burnBasis'
import { round10 } from '@/rules/energy/propose'

// How the burn is worked out, how sure it is, and what it still waits for.
export function EnergyInfo({ energy }: { energy: ReadyEnergy }): ReactElement {
  const { t, fmt, user } = useApp()
  const { needDays, needWeighIns } = energyConfig(user.settings.energyModel)
  const { isLearnt, loggedDays, weighIns } = burnBasis(energy, { needDays, needWeighIns })
  const sureKey = isLearnt ? 'progress.burn.learnt' : 'progress.burn.guess'
  return (
    <Info title={t('progress.energy')} wiki="how-burn-is-estimated" more={t('wiki.readMore')}>
      <p>{t('progress.energy.info')}</p>
      <p>{t(sureKey, { sd: fmt.energyNum(round10(energy.burn.doubt)) })}</p>
      {!isLearnt && (
        <p>
          {t('burn.missing.days', { n: loggedDays, of: needDays })},{' '}
          {t('burn.missing.weighIns', { n: weighIns, of: needWeighIns })}
        </p>
      )}
    </Info>
  )
}
