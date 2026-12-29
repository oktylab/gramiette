'use client'
import type { ReactElement } from 'react'
import { Card, Section } from '@/components/ui'
import { BurnBasis } from '@/components/energy/BurnBasis'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'
import { BasisRows } from './BasisRows'
import { BurnChart } from './BurnChart'

// The burn that the diary shows: how sure it is, how it moved and what it rests on.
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
