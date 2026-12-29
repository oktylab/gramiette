'use client'
import type { ReactElement } from 'react'
import { BarChart } from '@/components/charts'
import { Card, ErrorBox, Skeleton } from '@/components/ui'
import { shownEnergy } from '@/features/progress/overview/shownEnergy'
import type { Span } from '@/features/progress/range/range'
import { useHistory } from '@/features/progress/data/useHistory'
import { useReadyEnergy } from '@/features/progress/data/useReadyEnergy'
import { useApp } from '@/page/app/useApp'
import { EatAndBurn } from './EatAndBurn'
import { energyChart } from './energyChart'
import { EnergyInfo } from './EnergyInfo'
import { energyReadout, energyRows, energyTable } from './energyRows'
import { fromFirstLogged } from './fromFirstLogged'

// Not there while no day of the range has food.
export function EnergyCard({ days: span }: { days: Span }): ReactElement | null {
  const { t, fmt } = useApp()
  const { data: history, error, reload } = useHistory(span)
  const energy = useReadyEnergy()
  const title = t('progress.energy')
  if (!history)
    return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={330} />
  const days = fromFirstLogged(history.days)
  if (!days.some((day) => day.logged)) return null
  const chart = energyChart(days, energy, fmt)
  const rows = energyRows(chart, days.length, t, fmt)
  const table = energyTable(rows, !!chart.burned, t)
  return (
    <Card title={title} info={energy && <EnergyInfo energy={energy} />}>
      <EatAndBurn days={days} energy={energy} />
      <div className="mt-4">
        <BarChart
          key={`${days[0]?.date} ${days.length}`}
          label={title}
          dates={chart.columns.map((column) => column.first)}
          columns={chart.columns}
          level={chart.burned}
          format={(value) => shownEnergy(value, fmt)}
          axis={(value) => fmt.num(value, 0)}
          readout={(i) => energyReadout(rows[i], t)}
          table={table}
          height={160}
        />
      </div>
    </Card>
  )
}
