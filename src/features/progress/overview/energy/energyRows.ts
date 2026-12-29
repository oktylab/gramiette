import type { Readout, TableData } from '@/components/charts'
import { columnName } from '@/features/progress/dateWords'
import { shownEnergy } from '@/features/progress/overview/shownEnergy'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { round10 } from '@/rules/energy/propose'
import type { EnergyChart } from './energyChart'

// What one column of the chart says, in words.
interface EnergyRow {
  when: string
  eaten: string
  burned?: string
  target: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In step with the columns, null where nothing is known.
export function energyRows({ columns, burned }: EnergyChart, days: number, t: T, fmt: Fmt): (EnergyRow | null)[] {
  return columns.map(({ first, value, target }, i) => {
    if (value === null) return null
    const level = burned?.[i]
    return {
      when: columnName(first, days, t, fmt),
      eaten: shownEnergy(value, fmt),
      burned: level ? `~${shownEnergy(round10(level.value), fmt)}` : undefined,
      target: target === null ? '' : fmt.energy(target),
    }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyReadout(row: EnergyRow | null | undefined, t: T): Readout | null {
  if (!row) return null
  const eaten = { name: t('progress.eaten'), value: row.eaten }
  if (!row.burned) return { when: row.when, rows: [eaten] }
  return { when: row.when, rows: [eaten, { name: t('progress.burned'), value: row.burned }] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The newest first.
export function energyTable(rows: (EnergyRow | null)[], hasBurned: boolean, t: T): TableData {
  return {
    columns: [
      t('common.date'),
      t('progress.eaten'),
      ...(hasBurned ? [t('progress.burned')] : []),
      t('progress.target'),
    ],
    rows: rows
      .flatMap((row) => (row ? [[row.when, row.eaten, ...(hasBurned ? [row.burned ?? ''] : []), row.target]] : []))
      .reverse(),
  }
}
