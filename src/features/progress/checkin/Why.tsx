'use client'
import type { ReactElement } from 'react'
import { BurnBasis } from '@/components/energy/BurnBasis'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { useHistory } from '@/features/progress/useHistory'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'
import { BasisRows } from './BasisRows'
import { BurnChart } from './BurnChart'
import { reasons } from './reasons'

interface WhyProps {
  energy: ReadyEnergy
}

// Behind the verdict: the reason, what it rests on and how sure it is.
export function Why({ energy }: WhyProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { window } = energyConfig(user.settings.energyModel)
  const { data: history } = useHistory(window)
  const { kcal, doubt } = energy.burn
  return (
    <>
      <div className="px-[18px] pb-2">
        {reasons(energy, history?.days ?? [], { t, fmt, user }).map((reason) => (
          <p key={reason} className="mb-3">
            {reason}
          </p>
        ))}
        <div className="fig">
          {`~${fmt.energyNum(round10(kcal))}`}
          <small>{fmt.energyUnit}</small>
        </div>
        <p className="muted mt-1">{t('progress.burn.sd', { sd: fmt.energy(round10(doubt)) })}</p>
        <p className="muted">
          <BurnBasis energy={energy} />
        </p>
        <BurnChart points={energy.points} />
      </div>
      <BasisRows energy={energy} />
    </>
  )
}
