'use client'
import type { ReactElement } from 'react'
import { mean } from '@/components/charts'
import { Stat } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import type { HistoryDay } from '@/features/progress/useHistory'
import { wholeDays } from '@/features/progress/wholeDays'
import { useApp } from '@/page/app/useApp'
import { burnBasis } from '@/rules/energy/burnBasis'
import { round10 } from '@/rules/energy/propose'
import { BurnSplit } from './BurnSplit'

const NOTHING = '–'

interface EatAndBurnProps {
  days: HistoryDay[]
  energy: ReadyEnergy | null
}

// Two numbers side by side, each a day, and under both how sure the second one is.
export function EatAndBurn({ days, energy }: EatAndBurnProps): ReactElement {
  const { t, fmt, user } = useApp()
  const eaten = mean(wholeDays(days, energy).map(({ food }) => food.energy))
  const kcal = (value: number): string => fmt.energyNum(round10(value))
  const { isLearnt } = burnBasis(energy, energyConfig(user.settings.energyModel))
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
      {energy && (
        <p className="small muted mt-2">
          {t(isLearnt ? 'progress.burn.learnt' : 'progress.burn.guess', { sd: kcal(energy.burn.doubt) })}
        </p>
      )}
    </>
  )
}
