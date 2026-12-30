import { buckets, type Level, mean, type Readout, type TableData } from '@/components/charts'
import type { EnergyDay, ReadyEnergy } from '@/contracts/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import { mean as meanOf, round10 } from '@/domain/numbers'
import { columnName } from '@/features/progress/amounts/periodName'
import type { HistoryDay } from '@/features/progress/history/useHistory'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/makeFormat'

interface EnergyColumn {
  first: string
  value: number | null
  quiet: boolean
  target: number | null
}

interface EnergyChart {
  columns: EnergyColumn[]
  burned?: (Level | null)[]
}

interface EnergyRow {
  when: string
  eaten: string
  burned?: string
  target: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyChart(days: HistoryDay[], energy: ReadyEnergy | null, fmt: Fmt): EnergyChart {
  const dayOf = new Map(days.map((day) => [day.date, day]))
  const pointOf = new Map(energy?.points.map((point) => [point.date, point]))
  const groups = buckets([...dayOf.keys()], fmt.weekOf)
  const columns = groups.map((dates) => {
    const group = dates.flatMap((date) => dayOf.get(date) ?? [])
    const full = group.filter(({ date }) => {
      const point = pointOf.get(date)
      return !energy || (typeof point?.intake === 'number' && !point.low)
    })
    const eaten = mean((full.length ? full : group).map(({ food }) => food.energy))
    return {
      first: dates[0] ?? '',
      value: eaten === null ? null : fmt.energyValue(eaten),
      quiet: !full.length,
      target: mean(group.map((day) => day.targets?.energy)),
    }
  })
  return { columns, burned: burnedBy(groups, pointOf, fmt) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function burnedBy(groups: string[][], pointOf: Map<string, EnergyDay>, fmt: Fmt): EnergyChart['burned'] {
  const levels = groups.map((dates) => {
    const points = dates.flatMap((date) => pointOf.get(date) ?? [])
    if (!points.length) return null
    const kcal = meanOf(points.map((point) => point.burn))
    const sd = meanOf(points.map((point) => point.burnDoubt))
    return { value: fmt.energyValue(kcal), sd: fmt.energyValue(sd) }
  })
  return levels.filter(Boolean).length > 1 ? levels : undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fromFirstLogged(days: HistoryDay[]): HistoryDay[] {
  const first = days.findIndex((day) => day.logged)
  return first < 0 ? days : days.slice(Math.min(first, Math.max(0, days.length - DAYS_A_WEEK)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shownEnergy(value: number, fmt: Pick<Fmt, 'num' | 'energyUnit'>): string {
  return `${fmt.num(Math.round(value), 0)} ${fmt.energyUnit}`
}
