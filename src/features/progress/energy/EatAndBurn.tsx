'use client'
import type { ReactElement } from 'react'
import { mean } from '@/components/charts'
import { Stat } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { round10 } from '@/domain/numbers'
import type { HistoryDay } from '@/features/progress/history/useHistory'
import { wholeDays } from '@/features/progress/history/wholeDays'
import { useApp } from '@/page/app/useApp'
import { BurnSplit } from './BurnSplit'

interface EatAndBurnProps {
  days: HistoryDay[]
  energy: ReadyEnergy | null
}

export function EatAndBurn({ days, energy }: EatAndBurnProps): ReactElement {
  const { t, fmt } = useApp()
  const eaten = mean(wholeDays(days, energy).map(({ food }) => food.energy)) ?? 0
  const kcal = (value: number): string => fmt.energyNum(round10(value))
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-4">
        <Stat label={t('progress.eat')} value={kcal(eaten)} unit={fmt.energyUnit} />
        {energy && <Stat label={t('progress.burn')} about value={kcal(energy.burn.kcal)} unit={fmt.energyUnit} />}
      </div>
      {energy && <BurnSplit energy={energy} />}
    </>
  )
}
