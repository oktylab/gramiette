import type { ReactElement } from 'react'
import { meanKnown } from '@/frontend/features/progress/utils/charts/progressValues'
import { UiStat } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { round10 } from '@/shared/utils/numbers'
import type { HistoryDay } from '@/shared/schemas/diary/history'
import { progressWholeDays } from '@/frontend/features/progress/utils/range/progressWholeDays'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressBurnSplit } from './ProgressBurnSplit'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressEatAndBurnProps {
  days: HistoryDay[]
  energy: ReadyEnergy | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressEatAndBurn({ days, energy }: ProgressEatAndBurnProps): ReactElement {
  const { t, fmt } = useApp()
  const eaten = meanKnown(progressWholeDays(days, energy).map(({ food }) => food.energy)) ?? 0
  const kcal = (value: number): string => fmt.energyNum(round10(value))
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-16">
        <UiStat label={t('progress.eat')} value={kcal(eaten)} unit={fmt.energyUnit} />
        {energy && <UiStat label={t('progress.burn')} isRough value={kcal(energy.burn.kcal)} unit={fmt.energyUnit} />}
      </div>
      {energy && <ProgressBurnSplit energy={energy} />}
    </>
  )
}
