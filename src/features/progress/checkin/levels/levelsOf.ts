import type { ReadyEnergy } from '@/contracts/energy'
import { KCAL_PER_G, type MacroCode } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { decisionOf } from '@/features/progress/checkin/decision/decisionOf'

export interface TargetNow {
  kcal: number
  /** the one it would take the place of; null when it stays */
  from: number | null
  /** kcal that go away with the old one */
  less: number
  macros: Record<MacroCode, { g: number; kcal: number }>
}

export interface Levels {
  /** kcal a day, null while no whole day is known */
  eaten: number | null
  burned: number
  /** null while there is none */
  target: TargetNow | null
  /** what the longest bar stands for */
  most: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function levelsOf(energy: ReadyEnergy): Levels {
  const { basis, burn } = energy
  const target = targetNow(energy)
  const all = [basis.meanIntake, burn.kcal, target && target.kcal + target.less].map((kcal) => kcal ?? 0)
  return { eaten: basis.meanIntake, burned: burn.kcal, target, most: Math.max(...all) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The proposal while it can be answered, otherwise what stands.
function targetNow(energy: ReadyEnergy): TargetNow | null {
  const { isOpen, isChange, now, next } = decisionOf(energy)
  const isNew = isOpen && isChange
  const targets = isNew ? energy.proposed : energy.current
  const kcal = isNew ? next : now
  if (!targets || kcal === undefined) return null
  const from = isNew ? (now ?? null) : null
  return { kcal, from, less: Math.max(0, (from ?? kcal) - kcal), macros: macrosOf(targets) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function macrosOf(targets: MacroTargets): TargetNow['macros'] {
  const part = (code: MacroCode): { g: number; kcal: number } => {
    const g = targets[code] ?? 0
    return { g, kcal: g * KCAL_PER_G[code] }
  }
  return { protein: part('protein'), carbohydrate: part('carbohydrate'), fat: part('fat') }
}
