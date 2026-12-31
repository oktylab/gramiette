import { type ReactElement, useState } from 'react'
import { BodyWeighSheet } from '@/frontend/components/body/BodyWeighSheet'
import { UiCard, UiIconButton } from '@/frontend/components/ui'
import type { ProgressSpan } from '@/frontend/features/progress/utils/range/progressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useBodyHoldRange } from '@/frontend/hooks/body/useBodyHoldRange'
import type { ProgressWeightFacts } from '@/frontend/features/progress/utils/body/progressChangeFact'
import { ProgressWeighInsSheet } from './ProgressWeighInsSheet'
import { heldKg, weightChart } from '@/frontend/features/progress/utils/charts/progressWeightChart'
import { ProgressWeightFigure } from './ProgressWeightFigure'
import { ProgressWeightInfoButton } from './ProgressWeightInfoButton'
import { ProgressWeightChart } from './ProgressWeightChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressWeightHistoryCardProps {
  facts: ProgressWeightFacts
  days: ProgressSpan
  hasGoal: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressWeightHistoryCard({ facts, days, hasGoal }: ProgressWeightHistoryCardProps): ReactElement {
  const { t } = useApp()
  const [margin] = useBodyHoldRange()
  const [open, setOpen] = useState<'log' | 'all' | null>(null)
  const { items, energy, goal } = facts
  const last = items.at(-1) ?? items[0]
  const chart = weightChart(facts, { ...days, hasGoal })
  const held = { kg: heldKg(goal), margin: Number(margin) / 100 }
  const hasWay = items.length > 1
  const close = (): void => setOpen(null)
  return (
    <UiCard
      title={t('progress.weight')}
      info={
        hasWay && chart.hasTrend && energy && <ProgressWeightInfoButton energy={energy} chart={chart} last={last} />
      }
      action={
        <span className="flex *:-my-12 *:last:-me-10">
          <UiIconButton icon="list" label={t('progress.weighIns')} onClick={() => setOpen('all')} />
          <UiIconButton icon="plus" label={t('progress.weigh')} onClick={() => setOpen('log')} />
        </span>
      }
    >
      <ProgressWeightFigure chart={chart} held={held} facts={facts} last={last} />
      {hasWay && (
        <div className="mt-16">
          <ProgressWeightChart
            key={`${days.from}${days.to}`}
            chart={chart}
            held={held}
            goalKg={held.kg ? null : (goal?.targetKg ?? null)}
          />
        </div>
      )}
      {open === 'log' && <BodyWeighSheet lastKg={last.value} onClose={close} />}
      {open === 'all' && <ProgressWeighInsSheet items={items} onClose={close} />}
    </UiCard>
  )
}
