import type { ReactElement } from 'react'
import { ChartDot } from '@/frontend/components/charts/ChartDot'
import { PROGRESS_BURN_COLORS } from '@/frontend/features/progress/config/progress'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { round10 } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { burnParts } from '@/frontend/utils/energy/energyBurnBasis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressBurnSplitProps {
  energy: ReadyEnergy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressBurnSplit({ energy }: ProgressBurnSplitProps): ReactElement | null {
  const { t, fmt } = useApp()
  const parts = burnParts(energy.burn)
  if (!parts) return null
  const split = (['resting', 'activities', 'day'] as const).map((part) => ({ part, kcal: parts[part] }))
  return (
    <div className="mt-16">
      <div className="flex h-10 gap-2 overflow-hidden rounded-pill" aria-hidden>
        {split.map(({ part, kcal }) => (
          <i key={part} style={{ flexGrow: kcal, background: PROGRESS_BURN_COLORS[part] }} />
        ))}
      </div>
      <dl className="mt-12 grid gap-6 text-14">
        {split.map(({ part, kcal }) => (
          <div key={part} className="flex justify-between gap-12">
            <dt className="text-label-2 *:me-8">
              <ChartDot color={PROGRESS_BURN_COLORS[part]} />
              {t(`progress.burn.of.${part}`)}
            </dt>
            <dd className="tabular-nums">~{fmt.energy(round10(kcal))}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
