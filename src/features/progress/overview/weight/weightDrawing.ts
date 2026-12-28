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
  const ahead = chart.ahead ?? []
  const later = nothing(ahead.length)
  const dates = [...past, ...ahead.map((day) => day.date)]
  const shown = (values: Values): Values => values.map((kg) => (kg === null ? null : toShown(kg)))
  const bands = [...doubtOf(chart), ...heldBand(held, dates.length)]
  return {
    dates,
    lines: [
      { values: shown([...line, ...later]) },
      ...aheadLine(chart).map(({ values }) => ({ values: shown(values), ahead: true })),
    ],
    bands: bands.map(({ low, high }) => ({ low: shown(low), high: shown(high) })),
    dots: shown([...scale, ...later]),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From the trend of today into the weeks ahead.
function aheadLine({ past, line, ahead }: WeightChart): Line[] {
  if (!ahead) return []
  return [{ values: [...nothing(past.length - 1), line.at(-1) ?? null, ...ahead.map((day) => day.kg)] }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function doubtOf({ past, line, sd, hasTrend, ahead }: WeightChart): Band[] {
  const later = nothing(ahead?.length ?? 0)
  const around = (side: -1 | 1): Values => [
    ...line.map((kg, i) => (kg === null ? null : kg + side * (sd[i] ?? 0))),
    ...later,
  ]
  const bands = hasTrend ? [{ low: around(-1), high: around(1) }] : []
  if (!ahead) return bands
  const before = nothing(past.length)
  return [
    ...bands,
    { low: [...before, ...ahead.map((day) => day.low)], high: [...before, ...ahead.map((day) => day.high)] },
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
