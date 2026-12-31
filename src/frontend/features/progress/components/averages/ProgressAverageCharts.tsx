import type { HistoryAverage } from '@/shared/schemas/diary/history'
import {
  averageEnergyReadout,
  averageMacroReadout,
  averagesTable,
} from '@/frontend/features/progress/utils/charts/progressAveragesChart'
import type { ReactElement } from 'react'
import { ChartBars } from '@/frontend/components/charts/ChartBars'
import { ChartDot } from '@/frontend/components/charts/ChartDot'
import { ChartLines } from '@/frontend/components/charts/ChartLines'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { firstDayOf } from '@/frontend/features/progress/utils/range/progressPeriodName'
import { shownEnergy } from '@/frontend/features/progress/utils/charts/progressEnergyChart'
import { useApp } from '@/frontend/hooks/app/useApp'
import { averageEnergy, type ProgressAveragesBy } from '@/frontend/features/progress/utils/charts/progressAverage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAverageChartsProps {
  by: ProgressAveragesBy
  averages: HistoryAverage[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAverageCharts({ by, averages }: ProgressAverageChartsProps): ReactElement {
  const { t, fmt } = useApp()
  const dates = averages.map((average) => firstDayOf(average.period))
  const table = averagesTable(by, averages, t, fmt)
  return (
    <>
      <ChartBars
        label={t('nutrient.energy')}
        columns={averages.map((average) => ({ value: averageEnergy(average, fmt) }))}
        dates={dates}
        format={(value) => shownEnergy(value, fmt)}
        axis={(value) => fmt.num(value, 0)}
        readout={(i) => averageEnergyReadout(averages[i], t, fmt)}
        table={table}
        height={150}
      />
      <div>
        <ChartLines
          label={t('progress.macros')}
          dates={dates}
          lines={MACRO_CODES.map((code) => ({
            color: NUTRIENT_MACRO_COLOR[code],
            values: averages.map((one) => one.average[code] ?? null),
          }))}
          format={(value) => `${fmt.num(value, 0)} g`}
          axis={(value) => fmt.num(value, 0)}
          readout={(i) => averageMacroReadout(averages[i], t, fmt)}
          table={table}
          hasZero
          height={150}
        />
        <div className="mt-10 flex flex-wrap gap-x-16 gap-y-4 text-14 text-label-2">
          {MACRO_CODES.map((code) => (
            <span key={code} className="*:me-6">
              <ChartDot color={NUTRIENT_MACRO_COLOR[code]} />
              {t(`nutrient.${code}`)}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
