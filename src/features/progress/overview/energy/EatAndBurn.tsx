'use client'
import type { ReactElement } from 'react'
import { mean } from '@/components/charts'
import { Stat } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import type { HistoryDay } from '@/features/progress/useHistory'
import { wholeDays } from '@/features/progress/wholeDays'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'
import { BurnSplit } from './BurnSplit'

const NOTHING = '–'

interface EatAndBurnProps {
  days: HistoryDay[]
  energy: ReadyEnergy | null
}

// Two numbers side by side, each a day.
export function EatAndBurn({ days, energy }: EatAndBurnProps): ReactElement {
  const { t, fmt } = useApp()
  const eaten = mean(wholeDays(days, energy).map(({ food }) => food.energy))
  const kcal = (value: number): string => fmt.energyNum(round10(value))
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-4">
        <Stat
          label={t('progress.eat')}
          value={eaten === null ? NOTHING : kcal(eaten)}
          unit={eaten === null ? '' : fmt.energyUnit}
        />
        <Stat
          label={t('progress.burn')}
          about={!!energy}
          value={energy ? kcal(energy.burn.kcal) : NOTHING}
          unit={energy ? fmt.energyUnit : ''}
        />
      </div>
      {energy && <BurnSplit energy={energy} />}
    </>
  )
}
