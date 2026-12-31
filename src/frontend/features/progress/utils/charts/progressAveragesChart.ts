import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import type { ChartReadout, ChartTableData } from '@/frontend/schemas/chartFrame'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import type { T } from '@/shared/i18n/language/translator'
import type { HistoryAverage } from '@/shared/schemas/diary/history'
import { periodName } from '@/frontend/features/progress/utils/range/progressPeriodName'
import { averageEnergy, type ProgressAveragesBy } from './progressAverage'
import { shownEnergy } from './progressEnergyChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averageEnergyReadout(average: HistoryAverage | undefined, t: T, fmt: FormatFmt): ChartReadout | null {
  const energy = average ? averageEnergy(average, fmt) : null
  if (!average || energy === null) return null
  return { when: periodName(average.period, t, fmt), rows: [{ value: shownEnergy(energy, fmt) }] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averageMacroReadout(average: HistoryAverage | undefined, t: T, fmt: FormatFmt): ChartReadout | null {
  if (!average?.loggedDays) return null
  return { when: periodName(average.period, t, fmt), rows: macroRows(average, t, fmt) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averagesTable(
  by: ProgressAveragesBy,
  averages: HistoryAverage[],
  t: T,
  fmt: FormatFmt,
): ChartTableData {
  return {
    columns: [
      t(by === 'weeks' ? 'progress.week' : 'progress.month'),
      fmt.energyUnit,
      ...MACRO_CODES.map((code) => t(`nutrient.${code}`)),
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
function macroRows({ average }: HistoryAverage, t: T, fmt: FormatFmt): ChartReadout['rows'] {
  return MACRO_CODES.map((code) => {
    const grams = average[code]
    return {
      name: t(`nutrient.${code}`),
      value: grams === undefined ? '?' : `${fmt.num(grams, 0)} g`,
      color: NUTRIENT_MACRO_COLOR[code],
    }
  })
}
