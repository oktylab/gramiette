import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { RingDay } from '@/shared/schemas/diary/rings'
import { RING_METRICS } from '@/shared/enums/nutrients'
import { sum } from '@/shared/utils/numbers'
import type { NutrientFlags } from '@/shared/schemas/nutrients/nutrientMap'
import { waterMl } from '@/backend/utils/diary/water'
import { sumNutrients } from '@/shared/calculations/nutrients/amounts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Drink = Parameters<typeof waterMl>[0]

type Entry = Drink & { flags: NutrientFlags }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ringDay(date: string, entries: Entry[], targets: MacroTargets | null): RingDay {
  const food = sumNutrients(entries)
  const day: RingDay = { date, logged: entries.length > 0, values: {}, targets: {}, partial: [] }
  for (const code of RING_METRICS.filter((metric) => metric !== 'water')) {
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
