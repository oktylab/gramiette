import type { Line } from '@/components/charts'
import type { Goal } from '@/contracts/goals'
import type { WeightChart } from './weightChart'

type Values = (number | null)[]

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
// The weight that is held, when holding is the goal.
export function heldKg(goal: Goal | null): number | null {
  return goal?.kind === 'maintain' ? (goal.targetKg ?? goal.startKg) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The chart as lists over the past and the days ahead, in the person's unit.
export function weightDrawing(
  chart: WeightChart,
  held: { kg: number | null; margin: number },
  toShown: (kg: number) => number,
): Drawing {
  const { past, line, scale } = chart
  const ahead = chart.ahead?.plan ?? []
  const later = nothing(ahead.length)
  const dates = [...past, ...ahead.map((day) => day.date)]
  const shown = (values: Values): Values => values.map((kg) => (kg === null ? null : toShown(kg)))
  const bands = [...doubtOf(chart), ...heldBand(held, dates.length)]
  return {
    dates,
    lines: [
      { values: shown([...line, ...later]) },
      ...aheadLines(chart).map(({ values, ahead: way }) => ({ values: shown(values), ahead: way })),
    ],
    bands: bands.map(({ low, high }) => ({ low: shown(low), high: shown(high) })),
    dots: shown([...scale, ...later]),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From the trend of today into the weeks ahead: the plan, and the days of now.
function aheadLines({ past, line, ahead }: WeightChart): Line[] {
  if (!ahead) return []
  const from = (kg: Values): Values => [...nothing(past.length - 1), line.at(-1) ?? null, ...kg]
  const plan: Line = { values: from(ahead.plan.map((day) => day.kg)), ahead: 'plan' }
  return ahead.asNow ? [plan, { values: from(ahead.asNow), ahead: 'now' }] : [plan]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One weigh-in alone has no line to be unsure about.
function doubtOf({ past, scale, line, sd, hasTrend, ahead }: WeightChart): Band[] {
  const later = nothing(ahead?.plan.length ?? 0)
  const around = (side: -1 | 1): Values => [
    ...line.map((kg, i) => (kg === null ? null : kg + side * (sd[i] ?? 0))),
    ...later,
  ]
  const isLine = hasTrend && scale.filter((kg) => kg !== null).length > 1
  const bands = isLine ? [{ low: around(-1), high: around(1) }] : []
  if (!ahead) return bands
  const before = nothing(past.length)
  return [
    ...bands,
    { low: [...before, ...ahead.plan.map((day) => day.low)], high: [...before, ...ahead.plan.map((day) => day.high)] },
  ]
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
