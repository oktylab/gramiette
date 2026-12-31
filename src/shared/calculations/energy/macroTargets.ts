import { type MacroTargets, type TargetReasons } from '@/shared/schemas/energy/targets'
import { MACROS, PROTEIN_RATES } from '@/shared/config/energy/macros'
import type { EnergyConfig } from './energyConfig'
import type { GoalKind } from '@/shared/enums/goals'
import { clamp, roundTo } from '@/shared/utils/numbers'
import { KCAL_PER_G } from '@/shared/config/nutrients/nutrients'
import { type Body, composition, referenceWeight } from '@/shared/calculations/body/composition'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface TargetBody extends Body {
  trainingDays: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type FullTargets = Required<
  Pick<MacroTargets, 'energy' | 'protein' | 'fat' | 'saturatedFat' | 'carbohydrate' | 'fibre' | 'water'>
>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Ruled<Key extends 'protein' | 'fat' | 'fibre' | 'water'> {
  amount: number
  reason: TargetReasons[Key]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function proteinRate(kind: GoalKind, trains: boolean, basis: 'lean' | 'weight'): number {
  const phase = { lose: 'deficit', recomp: 'deficit', gain: 'gain', maintain: 'hold' } as const
  return PROTEIN_RATES[basis][phase[kind]][trains ? 'trains' : 'rests']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function saturatedGrams(energy: number, cfg: Pick<EnergyConfig, 'saturatedMost'>): number {
  return Math.round((energy * cfg.saturatedMost) / KCAL_PER_G.fat)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function macroTargets(kcal: number, body: TargetBody, kind: GoalKind, cfg: EnergyConfig): FullTargets {
  return ruledTargets(kcal, body, kind, cfg).targets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ruledTargets(
  kcal: number,
  body: TargetBody,
  kind: GoalKind,
  cfg: EnergyConfig,
): { targets: FullTargets; reasons: TargetReasons } {
  const energy = roundTo(kcal, 10)
  const protein = proteinOf(body, kind, cfg)
  const fat = fatOf(energy, body, cfg)
  const fibre = fibreOf(energy, cfg)
  const water = waterOf(body, cfg)
  const fit = fitted(energy, protein.amount, fat.amount, body)
  return {
    targets: {
      energy,
      ...fit,
      saturatedFat: saturatedGrams(energy, cfg),
      carbohydrate: roundTo(
        Math.max(0, energy - fit.protein * KCAL_PER_G.protein - fit.fat * KCAL_PER_G.fat) / KCAL_PER_G.carbohydrate,
        5,
      ),
      fibre: fibre.amount,
      water: water.amount,
    },
    reasons: {
      weightKg: body.weightKg,
      protein: { ...protein.reason, by: fit.protein < protein.amount ? 'room' : protein.reason.by },
      fat: { ...fat.reason, by: fit.fat < fat.amount ? 'room' : fat.reason.by },
      fibre: fibre.reason,
      water: water.reason,
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function proteinOf(
  body: TargetBody,
  kind: GoalKind,
  { proteinPerKg, proteinBasis, trainsFrom }: Pick<EnergyConfig, 'proteinBasis' | 'proteinPerKg' | 'trainsFrom'>,
): Ruled<'protein'> {
  const isTraining = body.trainingDays >= trainsFrom
  const perKg = proteinPerKg ?? proteinRate(kind, isTraining, proteinBasis)
  const kg = proteinBasis === 'lean' ? composition(body).leanKg : referenceWeight(body)
  const reason = { by: 'rate' as const, perKg, kg, basis: proteinBasis, trains: false, extra: 0 }
  if (proteinPerKg) return { amount: roundTo(perKg * kg, 5), reason }
  const leastPerKg = body.age >= MACROS.oldFrom ? MACROS.proteinLeastOld : MACROS.proteinLeast
  const weight = referenceWeight(body)
  const needsMore = body.lifeStage && body.lifeStage !== 'none' && body.lifeStage !== 'pregnant1'
  const extra = needsMore ? MACROS.proteinForTwo : 0
  const amount = roundTo(Math.max(perKg * kg, leastPerKg * weight) + extra, 5)
  if (perKg * kg < leastPerKg * weight)
    return { amount, reason: { ...reason, by: 'least', perKg: leastPerKg, kg: weight, basis: 'weight', extra } }
  const trains = isTraining && perKg > proteinRate(kind, false, proteinBasis)
  return { amount, reason: { ...reason, trains, extra } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waterOf(body: TargetBody, { waterPerKg: perKg }: Pick<EnergyConfig, 'waterPerKg'>): Ruled<'water'> {
  const male = body.sex === 'male' || (body.sex === 'other' && body.calcAs === 'male')
  const least = male ? MACROS.waterMale : MACROS.waterFemale
  const kg = referenceWeight(body)
  const { waterLeast, waterMost } = MACROS
  const training = body.trainingDays * MACROS.waterTraining
  const extra = waterForStage(body)
  return {
    amount: roundTo(clamp(Math.max(least, perKg * kg) + training + extra, waterLeast, waterMost), 100),
    reason: { by: perKg * kg < least ? 'least' : 'weight', perKg, kg, training, extra },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waterForStage({ lifeStage }: TargetBody): number {
  if (lifeStage?.startsWith('lactating')) return MACROS.waterLactating
  return lifeStage?.startsWith('pregnant') ? MACROS.waterPregnant : 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fibreOf(
  energy: number,
  { fibrePer1000, fibreLeast, fibreMost }: Pick<EnergyConfig, 'fibrePer1000' | 'fibreLeast' | 'fibreMost'>,
): Ruled<'fibre'> {
  const asked = (energy / 1000) * fibrePer1000
  if (asked < fibreLeast) return { amount: Math.round(fibreLeast), reason: { by: 'least' } }
  if (asked > fibreMost) return { amount: Math.round(fibreMost), reason: { by: 'most' } }
  return { amount: Math.round(asked), reason: { by: 'energy' } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fatOf(energy: number, body: TargetBody, cfg: EnergyConfig): Ruled<'fat'> {
  const kg = referenceWeight(body)
  const perKg = cfg.fatPerKg ?? cfg.fatAuto
  const asked = perKg * kg
  if (cfg.fatPerKg) return { amount: roundTo(asked, 5), reason: { by: 'rate', perKg, kg } }
  const least = (energy * cfg.fatLeast) / KCAL_PER_G.fat
  const most = (energy * Math.max(cfg.fatLeast, cfg.fatMost)) / KCAL_PER_G.fat
  if (asked < least) return { amount: roundTo(least, 5), reason: { by: 'least', perKg, kg } }
  if (asked > most) return { amount: roundTo(most, 5), reason: { by: 'most', perKg, kg } }
  return { amount: roundTo(asked, 5), reason: { by: 'rate', perKg, kg } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fitted(energy: number, protein: number, fat: number, body: TargetBody): { protein: number; fat: number } {
  if (protein * KCAL_PER_G.protein + fat * KCAL_PER_G.fat <= energy) return { protein, fat }
  const leastFat = Math.min(fat, roundTo(MACROS.fatSqueezed * referenceWeight(body), 5))
  const lessFat = Math.max(leastFat, Math.floor((energy - protein * KCAL_PER_G.protein) / (KCAL_PER_G.fat * 5)) * 5)
  if (protein * KCAL_PER_G.protein + lessFat * KCAL_PER_G.fat <= energy) return { protein, fat: lessFat }
  return {
    protein: Math.max(0, Math.floor((energy - lessFat * KCAL_PER_G.fat) / (KCAL_PER_G.protein * 5)) * 5),
    fat: lessFat,
  }
}
