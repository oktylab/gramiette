'use client'
import { type ReactElement, useState } from 'react'
import { BarChart, ChartTable } from '@/components/charts'
import { Card, ErrorBox, Info, Menu, Sheet, Skeleton } from '@/components/ui'
import { DAYS_A_WEEK } from '@/domain/days'
import { shownEnergy } from '@/features/progress/overview/shownEnergy'
import { FOOD_PERIODS, useFoodPeriod } from '@/features/progress/overview/useFoodPeriod'
import { useHeldHistory } from '@/features/progress/overview/useHeldHistory'
import { Periods } from '@/features/progress/Periods'
import type { HistoryDay } from '@/features/progress/useHistory'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { useApp } from '@/page/app/useApp'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { EatAndBurn } from './EatAndBurn'
import { energyChart } from './energyChart'
import { energyReadout, energyRows, energyTable } from './energyRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function EnergyCard(): ReactElement {
  const { t, fmt } = useApp()
  const [period, setPeriod] = useFoodPeriod()
  const [target, setTarget] = useStoredChoice('app-energy-target', ['on', 'off'], 'off')
  const [isTableOpen, setTableOpen] = useState(false)
  const { data: history, error, reload } = useHeldHistory(Number(period))
  const energy = useReadyEnergy()
  const title = t('progress.energy')
  if (!history)
    return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={330} />
  const days = fromFirstLogged(history.days)
  const chart = energyChart(days, energy, fmt)
  const goal = chart.columns.findLast((column) => column.target !== null)?.target
  const rows = energyRows(chart, days.length, t, fmt)
  const table = energyTable(rows, !!chart.burned, t)
  const info = energy && (
    <Info title={title} wiki="how-burn-is-estimated" more={t('wiki.readMore')}>
      {t('progress.energy.info')}
    </Info>
  )
  const menu = (
    <Menu
      label={title}
      items={[
        {
          label: t('progress.target.line'),
          checked: target === 'on',
          onClick: () => setTarget(target === 'on' ? 'off' : 'on'),
        },
        { icon: 'grid', label: t('progress.table'), onClick: () => setTableOpen(true) },
      ]}
    />
  )
  return (
    <Card title={title} info={info} action={menu}>
      <div className="mb-4">
        <Periods value={period} onChange={setPeriod} options={FOOD_PERIODS} />
      </div>
      <EatAndBurn days={days} energy={energy} />
      <div className="mt-4">
        <BarChart
          key={`${days[0]?.date} ${days.length}`}
          label={title}
          dates={chart.columns.map((column) => column.first)}
          columns={chart.columns}
          level={chart.burned}
          goal={target === 'on' && goal ? { value: fmt.energyValue(goal), name: t('progress.target') } : null}
          format={(value) => shownEnergy(value, fmt)}
          axis={(value) => fmt.num(value, 0)}
          readout={(i) => energyReadout(rows[i], t)}
          table={table}
          height={160}
        />
      </div>
      <Sheet open={isTableOpen} onClose={() => setTableOpen(false)} title={title} full>
        <ChartTable {...table} caption={title} />
      </Sheet>
    </Card>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The empty days before the diary began are not part of it, but a week is always drawn.
function fromFirstLogged(days: HistoryDay[]): HistoryDay[] {
  const first = days.findIndex((day) => day.logged)
  return first < 0 ? days : days.slice(Math.min(first, Math.max(0, days.length - DAYS_A_WEEK)))
}
