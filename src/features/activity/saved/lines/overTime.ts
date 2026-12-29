import type { ActivityLine } from '@/contracts/activities'
import { relDay } from '@/page/format/days'
import type { GraphLine } from '@/features/activity/route/graphLine'
import type { Look } from './look'

// As many times back.
const MOST_TIMES = 12

export interface Measure {
  key: string
  name: string
  /** null when that time has nothing to compare */
  value: (item: ActivityLine) => number | null
  say: (value: number) => string
}

// One value from one time to the next, up to this one. A single time is no line.
export function overTime({ item, list, t, fmt }: Look, { key, name, value, say }: Measure): GraphLine[] {
  const before = list.filter(({ kind, startedAt }) => kind === item.kind && startedAt < item.startedAt)
  const times = [item, ...before]
    .flatMap((one) => {
      const known = value(one)
      return known === null ? [] : [{ value: known, date: one.date }]
    })
    .slice(0, MOST_TIMES)
    .reverse()
  if (times.length < 2) return []
  const values = times.map((time) => time.value)
  return [
    {
      key,
      name,
      values,
      xs: values.map((_, i) => i),
      hasDots: true,
      say: (i) => `${say(values[i] ?? 0)}, ${relDay(times[i]?.date ?? item.date, t, fmt.date)}`,
      sayAll: t('act.graph.from', { from: say(values[0] ?? 0), to: say(values.at(-1) ?? 0) }),
    },
  ]
}
