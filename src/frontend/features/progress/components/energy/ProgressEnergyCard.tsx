import type { ReactElement } from 'react'
import { ChartBars } from '@/frontend/components/charts/ChartBars'
import { UiCard } from '@/frontend/components/ui'
import { useProgressHistory } from '@/frontend/features/progress/hooks/useProgressHistory'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressEatAndBurn } from './ProgressEatAndBurn'
import {
  energyChart,
  energyReadout,
  energyRows,
  energyTable,
  fromFirstOrWeek,
  shownEnergy,
} from '@/frontend/features/progress/utils/charts/progressEnergyChart'
import { ProgressEnergyInfoButton } from './ProgressEnergyInfoButton'
import { useProgressReadyEnergy } from '@/frontend/features/progress/hooks/useProgressReadyEnergy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressEnergyCardProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressEnergyCard(_props: ProgressEnergyCardProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { finished, hasFood } = useProgressRange()
  const history = useProgressHistory(finished)
  const energy = useProgressReadyEnergy()
  const title = t('progress.energy')
  const days = fromFirstOrWeek(history.days)
  if (!hasFood || !days.some((day) => day.logged)) return null
  const chart = energyChart(days, energy, fmt)
  const rows = energyRows(chart, days.length, t, fmt)
  const table = energyTable(rows, !!chart.burned, t)
  return (
    <UiCard title={title} info={energy && <ProgressEnergyInfoButton energy={energy} />}>
      <ProgressEatAndBurn days={days} energy={energy} />
      <div className="mt-16">
        <ChartBars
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
    </UiCard>
  )
}
