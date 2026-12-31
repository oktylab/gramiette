import type { ReactElement } from 'react'
import { EnergyBurnBasis } from '@/frontend/components/energy/EnergyBurnBasis'
import { UiCard, UiRow, UiSection, UiFigure } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { round10 } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { signed } from '@/frontend/utils/format/formatAmountText'
import { YouBurnChart } from './YouBurnChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouBurnFoundProps {
  energy: ReadyEnergy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouBurnFound({ energy }: YouBurnFoundProps): ReactElement {
  const { t, fmt } = useApp()
  const { basis, rate, body, points } = energy
  const { kcal, doubt } = energy.burn
  const weight = (kg: number): string => fmt.num(fmt.weightValue(kg), 2)
  const perWeek = (kg: number): string => signed(kg, (size) => `${weight(size)} ${fmt.weightUnit}`)
  return (
    <>
      <UiCard>
        <UiFigure unit={fmt.energyUnit}>
          <span className="text-label-3">~</span>
          {fmt.energyNum(round10(kcal))}
        </UiFigure>
        <p className="mt-4 text-label-2">{t('progress.burn.sd', { sd: fmt.energy(round10(doubt)) })}</p>
        <p className="text-label-2">
          <EnergyBurnBasis energy={energy} />
        </p>
        <YouBurnChart points={points} />
      </UiCard>
      <UiSection>
        <UiRow title={t('progress.why.days')} value={t('progress.count', { n: basis.loggedDays, of: basis.days })} />
        <UiRow title={t('progress.weighIns')} value={basis.weighIns} />
        {basis.meanIntake !== null && (
          <UiRow title={t('progress.eaten')} value={fmt.energy(round10(basis.meanIntake))} />
        )}
        {rate.trendKgPerWeek !== null && (
          <UiRow
            title={t('progress.why.rate')}
            subtitle={t('progress.why.planned', { v: perWeek(rate.wanted) })}
            value={perWeek(rate.trendKgPerWeek)}
          />
        )}
        {rate.kgPerWeek !== null && (
          <UiRow title={t('progress.why.byFood')} value={`${perWeek(rate.kgPerWeek)} ±${weight(rate.sd)}`} />
        )}
        {body.hiddenSure && <UiRow title={t('progress.why.water')} value={`~${fmt.weight(Math.abs(body.hiddenKg))}`} />}
        {basis.waists > 0 && <UiRow title={t('progress.why.waists')} value={basis.waists} />}
      </UiSection>
    </>
  )
}
