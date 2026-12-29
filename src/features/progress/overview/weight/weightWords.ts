import type { Readout, TableData } from '@/components/charts'
import { timeSpan } from '@/features/progress/dateWords'
import type { T } from '@/i18n'
import { cap } from '@/page/format/cap'
import type { Fmt } from '@/page/format/format'
import { signed } from '@/page/format/signed'
import { tenths } from '@/domain/numbers'
import { change } from './change'
import type { WeightChart } from './weightChart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightReadout(chart: WeightChart, i: number, t: T, fmt: Fmt): Readout | null {
  const { past, trend, scale } = chart
  const day = (date: string): string => cap(fmt.date(date, { weekday: 'short', day: 'numeric', month: 'short' }))
  const later = chart.ahead[i - past.length]
  if (later) return { when: day(later.date), rows: [{ value: `~${fmt.weight(later.kg)}` }] }

  const rows = [
    { name: t('progress.trend'), kg: trend[i] ?? null },
    { name: t('progress.scale'), kg: scale[i] ?? null },
  ].flatMap(({ name, kg }) => (kg === null ? [] : [{ name, value: fmt.weight(kg) }]))
  return rows.length ? { when: day(past[i] ?? ''), rows } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every weigh-in, the newest first.
export function weightTable({ past, scale, trend, hasTrend }: WeightChart, t: T, fmt: Fmt): TableData {
  const weight = (kg: number | null | undefined): string => (typeof kg === 'number' ? fmt.weight(kg) : '')
  return {
    columns: [t('common.date'), t('progress.scale'), ...(hasTrend ? [t('progress.trend')] : [])],
    rows: past
      .flatMap((date, i) =>
        typeof scale[i] === 'number'
          ? [[cap(fmt.date(date)), weight(scale[i]), ...(hasTrend ? [weight(trend[i])] : [])]]
          : [],
      )
      .reverse(),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How far the line went, and over how long.
export function changeFact({ past, line }: WeightChart, fmt: Fmt, locale: string): { time: string; by: string } | null {
  const moved = change(past, line)
  if (!moved) return null
  const by = tenths(fmt.weightValue(moved.by))
  return { time: timeSpan(moved.days, locale), by: signed(by, (size) => `${fmt.num(size, 1)} ${fmt.weightUnit}`) }
}
