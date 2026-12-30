'use client'
import type { ReactElement } from 'react'
import { BurnBasis } from '@/components/energy/BurnBasis'
import { Card, Section } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { round10 } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { BasisRows } from './BasisRows'
import { BurnChart } from './BurnChart'

export function BurnFound({ energy }: { energy: ReadyEnergy }): ReactElement {
  const { t, fmt } = useApp()
  const { kcal, doubt } = energy.burn
  return (
    <>
      <Card>
        <div className="fig">
          <span className="text-label-3">~</span>
          {fmt.energyNum(round10(kcal))}
          <small>{fmt.energyUnit}</small>
        </div>
        <p className="muted mt-1">{t('progress.burn.sd', { sd: fmt.energy(round10(doubt)) })}</p>
        <p className="muted">
          <BurnBasis energy={energy} />
        </p>
        <BurnChart points={energy.points} />
      </Card>
      <Section>
        <BasisRows energy={energy} />
      </Section>
    </>
  )
}
