import type { Line, Readout, TableData } from '@/components/charts'
import type { Goal } from '@/contracts/goals'
import { along } from '@/components/charts'
import { daysBetween, eachDate } from '@/domain/days'
import { type Span, type Way, wayAhead } from '@/features/progress/range/range'
import type { T } from '@/i18n'
import { cap } from '@/page/format/cap'
import type { Fmt } from '@/page/format/makeFormat'
import type { WeightFacts } from './changeFact'

const AHEAD_PER_PAST_DAY = 0.3

const LEAST_AHEAD_DAYS = 28

export type Values = (number | null)[]

export interface Shown extends Span {
  showsGoal: boolean
}

export interface WeightChart {
  past: string[]
  scale: (number | null)[]
  trend: (number | null)[]
  sd: (number | null)[]
  hasTrend: boolean
  line: (number | null)[]
  ahead: Way['days']
}

interface Band {
  low: Values
  high: Values
}

interface Drawing {
  dates: string[]
  lines: Line[]
  bands: Band[]
  dots: Values
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightChart(facts: WeightFacts, shown: Shown): WeightChart {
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
function firstDay(oldest: string, { from, to }: Span): string {
  const since = from > oldest ? from : oldest
  return since < to ? since : to
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function daysAhead(
  { items, energy, goal }: WeightFacts,
  { from, to, showsGoal }: Shown,
  daysBehind: number,
): Way['days'] {
  if (!energy || !goal) return []
  const { date, days } = wayAhead(energy.forecast)
  const isPart = from > items[0].date
  const least = isPart ? Math.min(LEAST_AHEAD_DAYS, daysBetween(from, to) + 1) : LEAST_AHEAD_DAYS
  const some = Math.max(least, Math.round(daysBehind * AHEAD_PER_PAST_DAY))
  return showsGoal && date ? days : days.slice(0, some)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heldKg(goal: Goal | null): number | null {
  return goal?.kind === 'maintain' ? (goal.targetKg ?? goal.startKg) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightDrawing(
  chart: WeightChart,
  held: { kg: number | null; margin: number },
  toShown: (kg: number) => number,
): Drawing {
  const { past, line, scale, ahead } = chart
  const later = nothing(ahead.length)
  const dates = [...past, ...ahead.map((day) => day.date)]
  const shown = (values: Values): Values => values.map((kg) => (kg === null ? null : toShown(kg)))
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
function lineAhead({ past, line, ahead }: WeightChart): Values {
  return [...nothing(past.length - 1), line.at(-1) ?? null, ...ahead.map((day) => day.kg)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function doubtOf({ scale, line, sd, hasTrend, ahead }: WeightChart): Band[] {
  const later = nothing(ahead.length)
  const around = (side: -1 | 1): Values => [
    ...line.map((kg, i) => (kg === null ? null : kg + side * (sd[i] ?? 0))),
    ...later,
  ]
  const isLine = hasTrend && scale.filter((kg) => kg !== null).length > 1
  return isLine ? [{ low: around(-1), high: around(1) }] : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heldBand({ kg, margin }: { kg: number | null; margin: number }, days: number): Band[] {
  if (!kg) return []
  const flat = (share: number): Values => Array.from({ length: days }, () => kg * share)
  return [{ low: flat(1 - margin), high: flat(1 + margin) }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nothing(days: number): null[] {
  return Array.from({ length: days }, () => null)
}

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
