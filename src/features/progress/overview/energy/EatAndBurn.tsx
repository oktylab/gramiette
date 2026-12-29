'use client'
import type { ReactElement } from 'react'
import { mean } from '@/components/charts'
import { Stat } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import type { HistoryDay } from '@/features/progress/data/useHistory'
import { wholeDays } from '@/features/progress/data/wholeDays'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'
import { BurnSplit } from './BurnSplit'

interface EatAndBurnProps {
  days: HistoryDay[]
  energy: ReadyEnergy | null
}

// Two numbers side by side, each a day. The burn is not there while it cannot be worked out.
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
