import type { ReactElement } from 'react'
import { UiCard } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { round10 } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressLevel } from './ProgressLevel'
import { progressLevels } from '@/frontend/features/progress/utils/checkin/progressLevels'
import { ProgressTargetLevel } from './ProgressTargetLevel'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressLevelsCardProps {
  energy: ReadyEnergy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressLevelsCard({ energy }: ProgressLevelsCardProps): ReactElement {
  const { t, fmt } = useApp()
  const { eaten, burned, target, most } = progressLevels(energy)
  return (
    <UiCard look="apart" title={t('progress.levels', { n: energy.basis.days })}>
      <div className="grid gap-16">
        {eaten !== null && (
          <ProgressLevel
            name={t('progress.eat')}
            value={fmt.energy(round10(eaten))}
            parts={[{ share: eaten / most }]}
          />
        )}
        <ProgressLevel
          name={t('progress.burn')}
          value={`~${fmt.energy(round10(burned))}`}
          parts={[{ share: burned / most }]}
        />
        {target && <ProgressTargetLevel target={target} most={most} />}
      </div>
    </UiCard>
  )
}
