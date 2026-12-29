'use client'
import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { Card, IconButton } from '@/components/ui'
import type { Span } from '@/features/progress/range/range'
import { useApp } from '@/page/app/useApp'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { WeighIns } from './WeighIns'
import { weightChart, type WeightFacts } from './weightChart'
import { heldKg } from './weightDrawing'
import { WeightFigure } from './WeightFigure'
import { WeightInfo } from './WeightInfo'
import { WeightPlot } from './WeightPlot'

interface WeightHistoryCardProps {
  facts: WeightFacts
  days: Span
  showsGoal: boolean
}

export function WeightHistoryCard({ facts, days, showsGoal }: WeightHistoryCardProps): ReactElement {
  const { t } = useApp()
  const [margin] = useStoredChoice('app-weight-range', ['1', '2', '3'], '1')
  const [open, setOpen] = useState<'log' | 'all' | null>(null)
  const { items, energy, goal } = facts
  const last = items.at(-1) ?? items[0]
  const chart = weightChart(facts, { ...days, showsGoal })
  const held = { kg: heldKg(goal), margin: Number(margin) / 100 }
  // one weigh-in alone has no way to draw, and is what the scale said
  const hasWay = items.length > 1
  const close = (): void => setOpen(null)
  return (
    <Card
      title={t('progress.weight')}
      info={hasWay && chart.hasTrend && energy && <WeightInfo energy={energy} chart={chart} last={last} />}
      action={
        <span className="flex">
          <IconButton icon="list" label={t('progress.weighIns')} onClick={() => setOpen('all')} />
          <IconButton icon="plus" label={t('progress.weigh')} onClick={() => setOpen('log')} />
        </span>
      }
    >
      <WeightFigure chart={chart} held={held} facts={facts} last={last} />
      {hasWay && (
        <div className="mt-4">
          <WeightPlot
            key={`${days.from}${days.to}`}
            chart={chart}
            held={held}
            goalKg={held.kg ? null : (goal?.targetKg ?? null)}
          />
        </div>
      )}
      {open === 'log' && <WeighSheet lastKg={last.value} onClose={close} />}
      {open === 'all' && <WeighIns items={items} onClose={close} />}
    </Card>
  )
}
