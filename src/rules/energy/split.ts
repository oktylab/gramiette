import type { EnergyConfig } from '@/config/settings/energy'
import type { GoalKind } from '@/domain/goals'
import { KCAL_PER_G, MACRO_CODES, type MacroCode } from '@/domain/macros'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { roundTo } from '@/domain/numbers'
import { macroTargets, saturatedGrams, type TargetBody } from './targets'

export interface EnergyToSplit {
  energy: number
  /** the targets of now */
  current: MacroTargets | null
  /** what the person typed */
  own: OwnTargets
  body: TargetBody
  kind: GoalKind
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// New energy into macros. The check-in and the plan page both ask here, so the same energy never comes with two sets of
// them. Fibre and water stay the person's own once they are set.
export function splitEnergy({ energy, current, own, body, kind, cfg }: EnergyToSplit): MacroTargets {
  const { fibre, water, ...ruled } = macroTargets(energy, body, kind, cfg)
  return {
    ...ruled,
    ...withOwn(energy, ruled, own),
    fibre: current?.fibre ?? fibre,
    water: own.water ?? current?.water ?? water,
    saturatedFat: saturatedLimit(energy, current, cfg),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Typed numbers stay as they are. Carbohydrate takes what the calories leave, and fat does when carbohydrate was typed.
export function withOwn(energy: number, ruled: Record<MacroCode, number>, own: OwnTargets): Record<MacroCode, number> {
  const { protein = ruled.protein, carbohydrate = ruled.carbohydrate, fat = ruled.fat } = own
  if (MACRO_CODES.every((macro) => own[macro] === undefined)) return { protein, carbohydrate, fat }
  if (own.carbohydrate === undefined)
    return { protein, fat, carbohydrate: gramsLeft(energy, { protein, fat }, 'carbohydrate') }
  if (own.fat === undefined) return { protein, carbohydrate, fat: gramsLeft(energy, { protein, carbohydrate }, 'fat') }
  return { protein, carbohydrate, fat }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function gramsLeft(energy: number, macros: OwnTargets, macro: MacroCode): number {
  return roundTo(Math.max(0, energy - macroKcal(macros)) / KCAL_PER_G[macro], 5)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function macroKcal({ protein = 0, carbohydrate = 0, fat = 0 }: OwnTargets): number {
  return protein * KCAL_PER_G.protein + carbohydrate * KCAL_PER_G.carbohydrate + fat * KCAL_PER_G.fat
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// It follows the energy, unless the person set a limit of their own.
function saturatedLimit(energy: number, current: MacroTargets | null, cfg: EnergyConfig): number {
  const { energy: before, saturatedFat: own } = current ?? {}
  const followed = before && own === saturatedGrams(before, cfg)
  return own === undefined || followed ? saturatedGrams(energy, cfg) : own
}
