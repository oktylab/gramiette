import type { EnergyConfig } from '@/config/settings/energy'
import type { GoalKind } from '@/domain/goals'
import { roundTo } from '@/domain/numbers'
import { KCAL_PER_G, MACRO_CODES, type MacroCode } from '@/domain/nutrients'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { macroTargets, saturatedGrams, type TargetBody } from './macroTargets'

interface EnergyToSplit {
  energy: number
  current: MacroTargets | null
  own: OwnTargets
  body: TargetBody
  kind: GoalKind
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function saturatedLimit(energy: number, current: MacroTargets | null, cfg: EnergyConfig): number {
  const { energy: before, saturatedFat: own } = current ?? {}
  const followed = before && own === saturatedGrams(before, cfg)
  return own === undefined || followed ? saturatedGrams(energy, cfg) : own
}
