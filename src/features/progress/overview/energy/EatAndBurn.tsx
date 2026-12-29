'use client'
import type { ReactElement } from 'react'
import { mean } from '@/components/charts'
import { BurnBasis } from '@/components/energy/BurnBasis'
import { Stat } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import type { HistoryDay } from '@/features/progress/useHistory'
import { wholeDays } from '@/features/progress/wholeDays'
import { useApp } from '@/page/app/useApp'
import { round10 } from '@/rules/energy/propose'

interface EatAndBurnProps {
  days: HistoryDay[]
  energy: ReadyEnergy | null
}

export function EatAndBurn({ days, energy }: EatAndBurnProps): ReactElement {
  const { t, fmt } = useApp()
  const eaten = mean(wholeDays(days, energy).map(({ food }) => food.energy))
  const kcal = (value: number): string => fmt.energyNum(round10(value))
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-4">
      <Stat
        label={t('progress.eat')}
        value={kcal(eaten ?? 0)}
        unit={fmt.energyUnit}
        note={eaten === null && t('progress.finished')}
      />
      {energy && (
        <Stat
          label={t('progress.burn')}
          about
          value={kcal(energy.burn.kcal)}
          unit={fmt.energyUnit}
          note={
            <>
              <span className="block">{`±${kcal(energy.burn.doubt)}`}</span>
              <BurnBasis energy={energy} />
            </>
          }
        />
      )}
    </div>
  )
}
