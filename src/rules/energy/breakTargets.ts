import { KCAL_PER_G } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { roundTo } from '@/domain/numbers'

// The extra energy comes as carbohydrate, which refills the glycogen: most of the point of a break.
export function breakTargets(before: MacroTargets, energyBefore: number, maintenance: number): MacroTargets {
  const energy = roundTo(maintenance, 10)
  if (before.carbohydrate === undefined) return { ...before, energy }
  const extra = (energy - energyBefore) / KCAL_PER_G.carbohydrate
  return { ...before, energy, carbohydrate: roundTo(Math.max(0, before.carbohydrate + extra), 5) }
}
