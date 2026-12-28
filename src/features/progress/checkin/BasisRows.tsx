'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { signed } from '@/features/progress/signed'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'

interface BasisRowsProps {
  energy: ReadyEnergy
}

export function BasisRows({ energy }: BasisRowsProps): ReactElement {
  const { t, fmt } = useApp()
  const { basis, rate, body } = energy
  const weight = (kg: number): string => fmt.num(fmt.weightValue(kg), 2)
  const perWeek = (kg: number): string => signed(kg, (size) => `${weight(size)} ${fmt.weightUnit}`)
  return (
    <>
      <Row title={t('progress.why.days')} value={t('progress.count', { n: basis.loggedDays, of: basis.days })} />
      <Row title={t('progress.weighIns')} value={basis.weighIns} />
      {basis.meanIntake !== null && <Row title={t('progress.eaten')} value={fmt.energy(round10(basis.meanIntake))} />}
      {rate.trendKgPerWeek !== null && (
        <Row
          title={t('progress.why.rate')}
          subtitle={t('progress.why.planned', { v: perWeek(rate.wanted) })}
          value={perWeek(rate.trendKgPerWeek)}
        />
      )}
      {rate.kgPerWeek !== null && (
        <Row title={t('progress.why.byFood')} value={`${perWeek(rate.kgPerWeek)} ±${weight(rate.sd)}`} />
      )}
      {body.hiddenSure && <Row title={t('progress.why.water')} value={`~${fmt.weight(Math.abs(body.hiddenKg))}`} />}
      {basis.waists > 0 && <Row title={t('progress.why.waists')} value={basis.waists} />}
    </>
  )
}
