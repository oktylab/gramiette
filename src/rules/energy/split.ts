import type { EnergyConfig } from '@/config/settings/energy'
import type { GoalKind } from '@/domain/goals'
import { KCAL_PER_G } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { roundTo } from '@/domain/numbers'
import { macroTargets, saturatedGrams, type TargetBody } from './targets'

export interface EnergyToSplit {
  energy: number
  /** the targets of now */
  current: MacroTargets | null
  body: TargetBody
  kind: GoalKind
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// New energy into macros, the way the person wants it. The check-in and the goal page both ask here, so the same energy
// never comes with two sets of macros.
export function splitEnergy(split: EnergyToSplit): MacroTargets {
  const { energy, current, cfg } = split
  return { ...mainMacros(split), saturatedFat: saturatedLimit(energy, current, cfg) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mainMacros({ energy, current, body, kind, cfg }: EnergyToSplit): MacroTargets {
  const { energy: before, protein, carbohydrate, fat } = current ?? {}
  const known = protein !== undefined && carbohydrate !== undefined && fat !== undefined
  if (cfg.onChange === 'formula' || !known || !before) {
    const { water, ...macros } = macroTargets(energy, body, kind, cfg)
    // fibre and water stay the person's own once they are set
    return { ...macros, fibre: current?.fibre ?? macros.fibre, water: current?.water ?? water }
  }
  const carbs = (energy - protein * KCAL_PER_G.protein - fat * KCAL_PER_G.fat) / KCAL_PER_G.carbohydrate
  if (cfg.onChange === 'carbs' && carbs >= 0) return { energy, protein, fat, carbohydrate: roundTo(carbs, 5) }
  const scale = energy / before
  return {
    energy,
    protein: roundTo(protein * scale, 5),
    fat: roundTo(fat * scale, 5),
    carbohydrate: roundTo(carbohydrate * scale, 5),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// It follows the energy, unless the person set a limit of their own.
function saturatedLimit(energy: number, current: MacroTargets | null, cfg: EnergyConfig): number {
  const { energy: before, saturatedFat: own } = current ?? {}
  const followed = before && own === saturatedGrams(before, cfg)
  return own === undefined || followed ? saturatedGrams(energy, cfg) : own
}
