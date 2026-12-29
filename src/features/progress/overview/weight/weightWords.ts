import type { Readout, TableData } from '@/components/charts'
import { timeSpan } from '@/features/progress/dateWords'
import type { T } from '@/i18n'
import { cap } from '@/page/format/cap'
import type { Fmt } from '@/page/format/format'
import { change } from './change'
import type { WeightChart } from './weightChart'

// kg. Less than this is no change.
const SAME = 0.1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightReadout(chart: WeightChart, i: number, t: T, fmt: Fmt): Readout | null {
  const { past, trend, scale } = chart
  const day = (date: string): string => cap(fmt.date(date, { weekday: 'short', day: 'numeric', month: 'short' }))
  const later = chart.ahead?.plan[i - past.length]
  if (later) {
    const asNow = chart.ahead?.asNow?.[i - past.length] ?? null
    const about = (kg: number): string => `~${fmt.weight(kg)}`
    if (asNow === null) return { when: day(later.date), rows: [{ value: about(later.kg) }] }
    const both = [
      { name: t('progress.ahead.now'), value: about(asNow) },
      { name: t('progress.ahead.plan'), value: about(later.kg) },
    ]
    return { when: day(later.date), rows: both }
  }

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
export function changeSentence({ past, line }: WeightChart, t: T, fmt: Fmt, locale: string): string | null {
  const moved = change(past, line)
  if (!moved) return null
  const time = timeSpan(moved.days, locale)
  if (Math.abs(moved.by) < SAME) return t('progress.weight.flat', { time })
  return t(moved.by < 0 ? 'progress.weight.down' : 'progress.weight.up', { v: fmt.weight(Math.abs(moved.by)), time })
}
