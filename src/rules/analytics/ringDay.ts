import { sum } from '@/domain/numbers'
import type { NutrientFlags } from '@/domain/nutrients'
import type { RingMetric } from '@/domain/rings'
import type { MacroTargets } from '@/domain/targets'
import { waterMl } from '@/rules/meals/water'
import { sumNutrients } from '@/rules/nutrients/sumNutrients'

type Drink = Parameters<typeof waterMl>[0]

type Entry = Drink & { flags: NutrientFlags }

export interface RingDay {
  date: string
  logged: boolean
  values: Partial<Record<RingMetric, number>>
  targets: Partial<Record<RingMetric, number>>
  partial: RingMetric[]
}

const NUTRIENTS = ['energy', 'protein', 'carbohydrate', 'fat', 'fibre'] as const

export function ringDay(date: string, entries: Entry[], targets: MacroTargets | null): RingDay {
  const food = sumNutrients(entries)
  const day: RingDay = { date, logged: entries.length > 0, values: {}, targets: {}, partial: [] }
  for (const code of NUTRIENTS) {
    const eaten = food.totals[code]
    if (eaten !== undefined) day.values[code] = eaten
    if (food.flags[code] === 'partial') day.partial.push(code)
    if (targets?.[code] !== undefined) day.targets[code] = targets[code]
  }
  const water = sum(entries.map(waterMl))
  if (water > 0) day.values.water = Math.round(water)
  if (targets?.water !== undefined) day.targets.water = targets.water
  return day
}
