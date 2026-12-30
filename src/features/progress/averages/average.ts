import { mean } from '@/components/charts'
import type { Eaten } from '@/components/nutrients/eaten'
import type { History } from '@/contracts/history'
import { MACRO_CODES } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import type { HistoryDay } from '@/features/progress/history/useHistory'
import type { Fmt } from '@/page/format/makeFormat'

const CODES = ['energy', ...MACRO_CODES] as const

interface AverageDay {
  eaten: Eaten
  targets: MacroTargets
}

export type AveragesBy = 'weeks' | 'months'

export type Average = History['weeks'][number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averageDay(days: Pick<HistoryDay, 'food' | 'partial' | 'targets'>[]): AverageDay {
  const eaten: Eaten = { totals: {}, flags: {}, count: days.length }
  const targets: MacroTargets = {}
  for (const code of CODES) {
    const average = mean(days.map(({ food }) => food[code]))
    const goal = mean(days.map((day) => day.targets?.[code]))
    if (average !== null) eaten.totals[code] = average
    if (days.some(({ partial }) => partial.includes(code))) eaten.flags[code] = 'partial'
    if (goal !== null) targets[code] = goal
  }
  return { eaten, targets }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fromFirstLogged(averages: Average[]): Average[] {
  const first = averages.findIndex((average) => average.loggedDays > 0)
  return first < 0 ? [] : averages.slice(first)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function averageEnergy({ average }: Average, fmt: Fmt): number | null {
  return average.energy === undefined ? null : fmt.energyValue(average.energy)
}
