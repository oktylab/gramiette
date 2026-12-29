'use client'
import { type ReactElement, useState } from 'react'
import { GhostChart } from '@/components/charts'
import { Card } from '@/components/ui'
import type { Span } from '@/features/progress/range/range'
import { useApp } from '@/page/app/useApp'
import { AheadRows } from './AheadRows'
import { GoalWeightRow } from './GoalWeightRow'
import { TrendInfo } from './TrendInfo'
import { useWeightChoices } from './useWeightChoices'
import { weightChart, type WeightFacts } from './weightChart'
import { heldKg } from './weightDrawing'
import { WeightFigure } from './WeightFigure'
import { WeightMenu } from './WeightMenu'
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
  const choices = useWeightChoices()
  const [sheet, setSheet] = useState<WeightSheet | null>(null)
  const { items, energy, goal, today } = facts
  const last = items.at(-1) ?? items[0]
  const chart = weightChart(facts, { ...days, showsGoal, wantsForecast: choices.forecast.isOn })
  const isFirst = items.length === 1
  const table = weightTable(chart, t, fmt)
  const held = { kg: heldKg(goal), margin: choices.margin }
  return (
    <Card
      title={t('progress.weight')}
      info={chart.hasTrend && <TrendInfo energy={energy} />}
      action={<WeightMenu choices={choices} hasTrend={chart.hasTrend} onOpen={setSheet} />}
    >
      <WeightFigure
        chart={chart}
        isFirst={isFirst}
        held={held}
        last={last}
        today={today}
        leadsWithTrend={choices.leadsWithTrend.isOn}
      />
      {isFirst && !chart.ahead && <GhostChart kind="line" />}
      <div className="mt-4" hidden={isFirst && !chart.ahead}>
        <WeightPlot
          key={`${days.from}${days.to}`}
          chart={chart}
          held={held}
          goalKg={held.kg ? null : (goal?.targetKg ?? null)}
          showsDots={choices.dots.isOn}
          table={table}
        />
      </div>
      {chart.ahead && energy && <AheadRows forecast={energy.forecast} goalKg={goal?.targetKg ?? null} today={today} />}
      <div className="-mx-[18px] mt-2">
        <GoalWeightRow goalKg={goal?.targetKg ?? null} />
      </div>
      <button type="button" className="btn mt-2" onClick={() => setSheet('log')}>
        {t('progress.weigh')}
      </button>
      <WeightSheets open={sheet} items={items} table={table} onClose={() => setSheet(null)} />
    </Card>
  )
}
