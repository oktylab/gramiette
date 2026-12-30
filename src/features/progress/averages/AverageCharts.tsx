'use client'
import type { ReactElement } from 'react'
import { BarChart, LineChart, type Readout, type TableData } from '@/components/charts'
import { MACROS } from '@/components/nutrients/macros'
import { firstDayOf, periodName } from '@/features/progress/amounts/periodName'
import { shownEnergy } from '@/features/progress/energy/energyChart'
import type { T } from '@/i18n'
import { useApp } from '@/page/app/useApp'
import type { Fmt } from '@/page/format/makeFormat'
import { type Average, averageEnergy, type AveragesBy } from './average'

const HEIGHT = 150

interface AverageChartsProps {
  by: AveragesBy
  averages: Average[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function energyReadout(average: Average | undefined, t: T, fmt: Fmt): Readout | null {
  const energy = average ? averageEnergy(average, fmt) : null
  if (!average || energy === null) return null
  return { when: periodName(average.period, t, fmt), rows: [{ value: shownEnergy(energy, fmt) }] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function macroReadout(average: Average | undefined, t: T, fmt: Fmt): Readout | null {
  if (!average?.loggedDays) return null
  return { when: periodName(average.period, t, fmt), rows: macroRows(average, t, fmt) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function averagesTable(by: AveragesBy, averages: Average[], t: T, fmt: Fmt): TableData {
  return {
    columns: [
      t(by === 'weeks' ? 'progress.week' : 'progress.month'),
      fmt.energyUnit,
      ...MACROS.map(({ code }) => t(`nutrient.${code}`)),
    ],
    rows: averages.map((average) => {
      const energy = averageEnergy(average, fmt)
      return [
        periodName(average.period, t, fmt),
        energy === null ? '?' : shownEnergy(energy, fmt),
        ...macroRows(average, t, fmt).map((row) => row.value),
      ]
    }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function macroRows({ average }: Average, t: T, fmt: Fmt): Readout['rows'] {
  return MACROS.map(({ code, color }) => {
    const grams = average[code]
    return {
      name: t(`nutrient.${code}`),
      value: grams === undefined ? '?' : `${fmt.num(grams, 0)} g`,
      color,
    }
  })
}
