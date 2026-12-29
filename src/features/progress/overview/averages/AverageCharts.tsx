'use client'
import type { ReactElement } from 'react'
import { BarChart, LineChart } from '@/components/charts'
import { MACROS } from '@/components/food/item/macros'
import { firstDayOf } from '@/features/progress/dateWords'
import { shownEnergy } from '@/features/progress/overview/shownEnergy'
import { useApp } from '@/page/app/useApp'
import { type Average, averageEnergy, type AveragesBy, averagesTable, energyReadout, macroReadout } from './averages'
import { HEIGHT } from './AverageCharts.const'

interface AverageChartsProps {
  by: AveragesBy
  averages: Average[]
}

export function AverageCharts({ by, averages }: AverageChartsProps): ReactElement {
  const { t, fmt } = useApp()
  const dates = averages.map((average) => firstDayOf(average.period))
  const table = averagesTable(by, averages, t, fmt)
  return (
    <>
      <BarChart
        label={t('nutrient.energy')}
        columns={averages.map((average) => ({ value: averageEnergy(average, fmt) }))}
        dates={dates}
        format={(value) => shownEnergy(value, fmt)}
        axis={(value) => fmt.num(value, 0)}
        readout={(i) => energyReadout(averages[i], t, fmt)}
        table={table}
        height={HEIGHT}
      />
      <div>
        <LineChart
          label={t('progress.macros')}
          dates={dates}
          lines={MACROS.map(({ code, color }) => ({ color, values: averages.map((one) => one.average[code] ?? null) }))}
          format={(value) => `${fmt.num(value, 0)} g`}
          axis={(value) => fmt.num(value, 0)}
          readout={(i) => macroReadout(averages[i], t, fmt)}
          table={table}
          zero
          height={HEIGHT}
        />
        <div className="legend">
          {MACROS.map(({ code, color }) => (
            <span key={code}>
              <i style={{ background: color }} />
              {t(`nutrient.${code}`)}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
