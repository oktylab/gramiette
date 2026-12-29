import type { Readout, TableData } from '@/components/charts'
import { MACROS } from '@/components/food/item/macros'
import type { History } from '@/contracts/history'
import { periodName } from '@/features/progress/dateWords'
import { shownEnergy } from '@/features/progress/overview/shownEnergy'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

export type AveragesBy = 'weeks' | 'months'
export type Average = History['weeks'][number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The empty weeks before the diary began are not part of it.
export function fromFirstLogged(averages: Average[]): Average[] {
  const first = averages.findIndex((average) => average.loggedDays > 0)
  return first < 0 ? [] : averages.slice(first)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In the person's unit, null when no food of the period states it.
export function averageEnergy({ average }: Average, fmt: Fmt): number | null {
  return average.energy === undefined ? null : fmt.energyValue(average.energy)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyReadout(average: Average | undefined, t: T, fmt: Fmt): Readout | null {
  const energy = average ? averageEnergy(average, fmt) : null
  if (!average || energy === null) return null
  return { when: periodName(average.period, t, fmt), rows: [{ value: shownEnergy(energy, fmt) }] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function macroReadout(average: Average | undefined, t: T, fmt: Fmt): Readout | null {
  if (!average?.loggedDays) return null
  return { when: periodName(average.period, t, fmt), rows: macroRows(average, t, fmt) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averagesTable(by: AveragesBy, averages: Average[], t: T, fmt: Fmt): TableData {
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
