import type { ReadyEnergy } from '@/contracts/energy'
import { KCAL_PER_G, type MacroCode } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import { decisionOf } from '@/features/progress/checkin/checkinActions'

export interface TargetNow {
  kcal: number
  from: number | null
  less: number
  macros: Record<MacroCode, { g: number; kcal: number }>
}

interface Levels {
  eaten: number | null
  burned: number
  target: TargetNow | null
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
