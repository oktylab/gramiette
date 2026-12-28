'use client'
import { type ReactElement, useState } from 'react'
import { Card } from '@/components/ui'
import { Periods } from '@/features/progress/Periods'
import { useApp } from '@/page/app/useApp'
import { GoalWeightRow } from './GoalWeightRow'
import { TrendInfo } from './TrendInfo'
import { useWeightChoices, WEIGHT_PERIODS } from './useWeightChoices'
import { goalStart, weightChart, type WeightFacts } from './weightChart'
import { heldKg } from './weightDrawing'
import { WeightFigure } from './WeightFigure'
import { WeightMenu } from './WeightMenu'
import { WeightPlot } from './WeightPlot'
import { type WeightSheet, WeightSheets } from './WeightSheets'
import { weightTable } from './weightWords'

export function WeightHistoryCard(facts: WeightFacts): ReactElement {
  const { t, fmt } = useApp()
  const choices = useWeightChoices()
  const [sheet, setSheet] = useState<WeightSheet | null>(null)
  const { items, energy, goal, today } = facts
  const last = items.at(-1) ?? items[0]
  const canShowGoal = goalStart(facts) !== null
  const period = choices.period === 'goal' && !canShowGoal ? 'all' : choices.period
  const chart = weightChart(facts, period, choices.forecast.isOn)
  const table = weightTable(chart, t, fmt)
  const held = { kg: heldKg(goal), margin: choices.margin }
  return (
    <Card
      title={t('progress.weight')}
      info={chart.hasTrend && <TrendInfo energy={energy} />}
      action={<WeightMenu choices={choices} hasTrend={chart.hasTrend} onOpen={setSheet} />}
    >
      <div className="mb-4">
        <Periods
          value={period}
          onChange={choices.setPeriod}
          options={WEIGHT_PERIODS.filter((option) => option !== 'goal' || canShowGoal)}
        />
      </div>
      <WeightFigure chart={chart} held={held} last={last} today={today} leadsWithTrend={choices.leadsWithTrend.isOn} />
      <div className="mt-4">
        <WeightPlot
          key={period}
          chart={chart}
          held={held}
          goalKg={held.kg ? null : (goal?.targetKg ?? null)}
          showsDots={choices.dots.isOn}
          table={table}
        />
      </div>
      <div className="-mx-[18px] mt-2">
        <GoalWeightRow
          goalKg={goal?.targetKg ?? null}
          on={chart.ahead && (energy?.forecast.date ?? null)}
          today={today}
        />
      </div>
      <button type="button" className="btn mt-2" onClick={() => setSheet('log')}>
        {t('progress.weigh')}
      </button>
      <WeightSheets open={sheet} items={items} table={table} onClose={() => setSheet(null)} />
    </Card>
  )
}
