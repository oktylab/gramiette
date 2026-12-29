'use client'
import { type ReactElement, useState } from 'react'
import { GhostChart } from '@/components/charts'
import { Card, IconButton, Row } from '@/components/ui'
import type { Span } from '@/features/progress/range/range'
import { useApp } from '@/page/app/useApp'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { AheadRows } from './AheadRows'
import { GoalWeightRow } from './GoalWeightRow'
import { TrendInfo } from './TrendInfo'
import { weightChart, type WeightFacts } from './weightChart'
import { heldKg } from './weightDrawing'
import { WeightFigure } from './WeightFigure'
import { WeightPlot } from './WeightPlot'
import { type WeightSheet, WeightSheets } from './WeightSheets'
import { weightTable } from './weightWords'

interface WeightHistoryCardProps {
  facts: WeightFacts
  days: Span
  showsGoal: boolean
}

export function WeightHistoryCard({ facts, days, showsGoal }: WeightHistoryCardProps): ReactElement {
  const { t, fmt } = useApp()
  const [margin] = useStoredChoice('app-weight-range', ['1', '2', '3'], '1')
  const [sheet, setSheet] = useState<WeightSheet | null>(null)
  const { items, energy, goal, today } = facts
  const last = items.at(-1) ?? items[0]
  const chart = weightChart(facts, { ...days, showsGoal })
  const isFirst = items.length === 1
  const table = weightTable(chart, t, fmt)
  const held = { kg: heldKg(goal), margin: Number(margin) / 100 }
  return (
    <Card
      title={t('progress.weight')}
      info={chart.hasTrend && <TrendInfo energy={energy} />}
      action={<IconButton icon="grid" label={t('progress.table')} onClick={() => setSheet('table')} />}
    >
      <WeightFigure chart={chart} isFirst={isFirst} held={held} last={last} today={today} />
      {isFirst && !chart.ahead && <GhostChart kind="line" />}
      <div className="mt-4" hidden={isFirst && !chart.ahead}>
        <WeightPlot
          key={`${days.from}${days.to}`}
          chart={chart}
          held={held}
          goalKg={held.kg ? null : (goal?.targetKg ?? null)}
          table={table}
        />
      </div>
      {chart.ahead && energy && <AheadRows forecast={energy.forecast} goalKg={goal?.targetKg ?? null} today={today} />}
      <div className="-mx-[18px] mt-2">
        <GoalWeightRow goalKg={goal?.targetKg ?? null} />
        <Row title={t('progress.weighIns')} value={items.length} chevron onClick={() => setSheet('all')} />
      </div>
      <button type="button" className="btn mt-2" onClick={() => setSheet('log')}>
        {t('progress.weigh')}
      </button>
      <WeightSheets open={sheet} items={items} table={table} onClose={() => setSheet(null)} />
    </Card>
  )
}
