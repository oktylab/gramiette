import { buckets, mean } from '@/components/charts'
import type { EnergyDay, ReadyEnergy } from '@/contracts/energy'
import { mean as meanOf } from '@/domain/numbers'
import type { HistoryDay } from '@/features/progress/useHistory'
import type { Fmt } from '@/page/format/format'
import { eatenOf } from '@/rules/analytics/eatenOf'

interface Level {
  value: number
  sd: number
}

export interface EnergyColumn {
  /** its first day */
  first: string
  /** eaten a day, in the person's unit */
  value: number | null
  /** only logged in part, or it looks so and nobody has said */
  quiet: boolean
  /** kcal */
  target: number | null
}

export interface EnergyChart {
  columns: EnergyColumn[]
  /** burned a day, in the person's unit: only when it is known for every column */
  burned?: Level[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyChart(days: HistoryDay[], energy: ReadyEnergy | null, fmt: Fmt): EnergyChart {
  const dayOf = new Map(days.map((day) => [day.date, day]))
  const pointOf = new Map(energy?.points.map((point) => [point.date, point]))
  const groups = buckets([...dayOf.keys()], fmt.weekOf)
  const columns = groups.map((dates) => {
    const group = dates.flatMap((date) => dayOf.get(date) ?? [])
    const full = group.filter(({ date }) => {
      const point = pointOf.get(date)
      return !energy || (typeof point?.intake === 'number' && !point.low)
    })
    const eaten = mean((full.length ? full : group).map((day) => eatenOf(day, 'energy')))
    return {
      first: dates[0] ?? '',
      value: eaten === null ? null : fmt.energyValue(eaten),
      quiet: !full.length,
      target: mean(group.map((day) => day.targets?.energy)),
    }
  })
  return { columns, burned: burnedBy(groups, pointOf, fmt) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function burnedBy(groups: string[][], pointOf: Map<string, EnergyDay>, fmt: Fmt): Level[] | undefined {
  const levels = groups.flatMap((dates) => {
    const points = dates.flatMap((date) => pointOf.get(date) ?? [])
    if (!points.length) return []
    const kcal = meanOf(points.map((point) => point.burn))
    const sd = meanOf(points.map((point) => point.burnDoubt))
    return [{ value: fmt.energyValue(kcal), sd: fmt.energyValue(sd) }]
  })
  return levels.length > 1 && levels.length === groups.length ? levels : undefined
}
