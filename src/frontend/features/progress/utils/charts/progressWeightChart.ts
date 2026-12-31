import { PROGRESS_WEIGHT_AHEAD } from '@/frontend/features/progress/config/progress'
import {
  type ChartBand,
  type ChartLine,
  type ChartReadout,
  type ChartTableData,
  type ChartValues,
} from '@/frontend/schemas/chartFrame'
import type { Goal } from '@/shared/schemas/energy/goals'
import { along } from '@/frontend/features/progress/utils/charts/progressValues'
import { daysBetween, eachDate } from '@/shared/utils/days'
import { type ProgressSpan, type ProgressWay, wayAhead } from '@/frontend/features/progress/utils/range/progressRange'
import type { T } from '@/shared/i18n/language/translator'
import { formatCap } from '@/frontend/utils/format/formatCap'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import type { ProgressWeightFacts } from '@/frontend/features/progress/utils/body/progressChangeFact'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressShown extends ProgressSpan {
  hasGoal: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressWeightLine {
  past: string[]
  scale: ChartValues
  trend: ChartValues
  sd: ChartValues
  hasTrend: boolean
  line: ChartValues
  ahead: ProgressWay['days']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ProgressHeldWeight {
  kg: number | null
  margin: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Drawing {
  dates: string[]
  lines: ChartLine[]
  bands: ChartBand[]
  dots: ChartValues
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightChart(facts: ProgressWeightFacts, shown: ProgressShown): ProgressWeightLine {
  const { items, energy, today } = facts
  const isUpToNow = shown.to === today
  const past = eachDate(firstDay(items[0].date, shown), shown.to)
  const points = energy?.points ?? []
  const scale = along(past, items, (item) => item.value)
  const trend = along(past, points, (point) => point.trendKg)
  const hasTrend = trend.some((kg) => kg !== null)
  return {
    past,
    scale,
    trend,
    sd: along(past, points, (point) => point.trendSd),
    hasTrend,
    line: hasTrend ? trend : scale,
    ahead: isUpToNow && hasTrend ? daysAhead(facts, shown, past.length) : [],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstDay(oldest: string, { from, to }: ProgressSpan): string {
  const since = from > oldest ? from : oldest
  return since < to ? since : to
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function daysAhead(
  { items, energy, goal }: ProgressWeightFacts,
  { from, to, hasGoal }: ProgressShown,
  daysBehind: number,
): ProgressWay['days'] {
  if (!energy || !goal) return []
  const { date, days } = wayAhead(energy.forecast)
  const isPart = from > items[0].date
  const least = isPart
    ? Math.min(PROGRESS_WEIGHT_AHEAD.leastDays, daysBetween(from, to) + 1)
    : PROGRESS_WEIGHT_AHEAD.leastDays
  const some = Math.max(least, Math.round(daysBehind * PROGRESS_WEIGHT_AHEAD.perPastDay))
  return hasGoal && date ? days : days.slice(0, some)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heldKg(goal: Goal | null): number | null {
  return goal?.kind === 'maintain' ? (goal.targetKg ?? goal.startKg) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightDrawing(
  chart: ProgressWeightLine,
  held: ProgressHeldWeight,
  toShown: (kg: number) => number,
): Drawing {
  const { past, line, scale, ahead } = chart
  const later = nothing(ahead.length)
  const dates = [...past, ...ahead.map((day) => day.date)]
  const shown = (values: ChartValues): ChartValues => values.map((kg) => (kg === null ? null : toShown(kg)))
  const bands = [...doubtOf(chart), ...heldBand(held, dates.length)]
  return {
    dates,
    lines: [
      { values: shown([...line, ...later]) },
      ...(ahead.length ? [{ values: shown(lineAhead(chart)), isAhead: true }] : []),
    ],
    bands: bands.map(({ low, high }) => ({ low: shown(low), high: shown(high) })),
    dots: shown([...scale, ...later]),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lineAhead({ past, line, ahead }: ProgressWeightLine): ChartValues {
  return [...nothing(past.length - 1), line.at(-1) ?? null, ...ahead.map((day) => day.kg)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function doubtOf({ scale, line, sd, hasTrend, ahead }: ProgressWeightLine): ChartBand[] {
  const later = nothing(ahead.length)
  const around = (side: -1 | 1): ChartValues => [
    ...line.map((kg, i) => (kg === null ? null : kg + side * (sd[i] ?? 0))),
    ...later,
  ]
  const isLine = hasTrend && scale.filter((kg) => kg !== null).length > 1
  return isLine ? [{ low: around(-1), high: around(1) }] : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heldBand({ kg, margin }: ProgressHeldWeight, days: number): ChartBand[] {
  if (!kg) return []
  const flat = (share: number): ChartValues => Array.from({ length: days }, () => kg * share)
  return [{ low: flat(1 - margin), high: flat(1 + margin) }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nothing(days: number): null[] {
  return Array.from({ length: days }, () => null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightReadout(chart: ProgressWeightLine, i: number, t: T, fmt: FormatFmt): ChartReadout | null {
  const { past, trend, scale } = chart
  const day = (date: string): string => formatCap(fmt.date(date, { weekday: 'short', day: 'numeric', month: 'short' }))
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
export function weightTable(
  { past, scale, trend, hasTrend }: ProgressWeightLine,
  t: T,
  fmt: FormatFmt,
): ChartTableData {
  const weight = (kg: number | null | undefined): string => (typeof kg === 'number' ? fmt.weight(kg) : '')
  return {
    columns: [t('common.date'), t('progress.scale'), ...(hasTrend ? [t('progress.trend')] : [])],
    rows: past
      .flatMap((date, i) =>
        typeof scale[i] === 'number'
          ? [[formatCap(fmt.date(date)), weight(scale[i]), ...(hasTrend ? [weight(trend[i])] : [])]]
          : [],
      )
      .reverse(),
  }
}
