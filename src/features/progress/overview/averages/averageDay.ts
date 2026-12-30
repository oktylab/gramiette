import { mean } from '@/components/charts'
import type { Eaten } from '@/components/food/plate/eaten'
import { MACRO_CODES } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import type { HistoryDay } from '@/features/progress/data/useHistory'

const CODES = ['energy', ...MACRO_CODES] as const

interface AverageDay {
  eaten: Eaten
  targets: MacroTargets
}

// The usual day of many, read like one day: what was eaten on it and what was meant to be.
export function averageDay(days: Pick<HistoryDay, 'food' | 'partial' | 'targets'>[]): AverageDay {
  const eaten: Eaten = { totals: {}, flags: {}, count: days.length }
  const targets: MacroTargets = {}
  for (const code of CODES) {
    const average = mean(days.map(({ food }) => food[code]))
    const goal = mean(days.map((day) => day.targets?.[code]))
    if (average !== null) eaten.totals[code] = average
    // one food that does not say makes the average the least it can be
    if (days.some(({ partial }) => partial.includes(code))) eaten.flags[code] = 'partial'
    if (goal !== null) targets[code] = goal
  }
  return { eaten, targets }
}
