import type { EnergyConfig } from '@/config/settings/energy'
import type { GoalKind } from '@/domain/goals'
import { KCAL_PER_G } from '@/domain/macros'
import type { TargetReasons } from '@/domain/targetReasons'
import type { MacroTargets } from '@/domain/targets'
import { type Body, composition, referenceWeight } from './body'
import { clamp, roundTo } from '@/domain/numbers'

export interface TargetBody extends Body {
  trainingDays: number
}

type FullTargets = Required<
  Pick<MacroTargets, 'energy' | 'protein' | 'fat' | 'saturatedFat' | 'carbohydrate' | 'fibre' | 'water'>
>

interface Ruled<Key extends 'protein' | 'fat' | 'fibre' | 'water'> {
  amount: number
  reason: TargetReasons[Key]
}

// g per kg, of lean mass or of body weight, for who trains and who does not. In a deficit people who lift do best at 2.3 to
// 3.1 g per kg of lean mass (Helms 2014); more helps, but very little per extra gram (Refalo 2025). Without lifting, muscle
// holds from about 1.3 g per kg of body weight. Holding or gaining, 1.6 covers growth for most (Morton 2018).
const PROTEIN = {
  lean: { deficit: { trains: 2.6, rests: 2.0 }, gain: { trains: 2.2, rests: 2.2 }, hold: { trains: 2.0, rests: 1.6 } },
  weight: {
    deficit: { trains: 2.0, rests: 1.5 },
    gain: { trains: 1.8, rests: 1.8 },
    hold: { trains: 1.6, rests: 1.3 },
  },
}

const PHASE = { lose: 'deficit', recomp: 'deficit', gain: 'gain', maintain: 'hold' } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function proteinRate(kind: GoalKind, trains: boolean, basis: 'lean' | 'weight'): number {
  return PROTEIN[basis][PHASE[kind]][trains ? 'trains' : 'rests']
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
  // never under what the age asks for, 1.2 g/kg from 65 on (PROT-AGE) and 0.8 before; pregnancy adds 25 g
  const leastPerKg = body.age >= 65 ? 1.2 : 0.8
  const weight = referenceWeight(body)
  const needsMore = body.lifeStage && body.lifeStage !== 'none' && body.lifeStage !== 'pregnant1'
  const extra = needsMore ? 25 : 0
  const amount = roundTo(Math.max(perKg * kg, leastPerKg * weight) + extra, 5)
  if (perKg * kg < leastPerKg * weight)
    return { amount, reason: { ...reason, by: 'least', perKg: leastPerKg, kg: weight, basis: 'weight', extra } }
  const trains = isTraining && perKg > proteinRate(kind, false, proteinBasis)
  return { amount, reason: { ...reason, trains, extra } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ml a day: 30 per kg, never under the European reference (2.0 l for men and 1.6 l for women, of which food gives a fifth),
// a little more with training.
function waterOf(body: TargetBody, { waterPerKg: perKg }: Pick<EnergyConfig, 'waterPerKg'>): Ruled<'water'> {
  const male = body.sex === 'male' || (body.sex === 'other' && body.calcAs === 'male')
  const least = male ? 2000 : 1600
  const kg = referenceWeight(body)
  const training = body.trainingDays * 50
  const extra = waterForStage(body)
  return {
    amount: roundTo(clamp(Math.max(least, perKg * kg) + training + extra, 1000, 5000), 100),
    reason: { by: perKg * kg < least ? 'least' : 'weight', perKg, kg, training, extra },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waterForStage({ lifeStage }: TargetBody): number {
  if (lifeStage?.startsWith('lactating')) return 700
  return lifeStage?.startsWith('pregnant') ? 300 : 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A limit, not a goal: a tenth of the energy (WHO 2023).
export function saturatedGrams(energy: number, cfg: Pick<EnergyConfig, 'saturatedMost'>): number {
  return Math.round((energy * cfg.saturatedMost) / 9)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function macroTargets(kcal: number, body: TargetBody, kind: GoalKind, cfg: EnergyConfig): FullTargets {
  return ruledTargets(kcal, body, kind, cfg).targets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The targets and what made each of them. Carbohydrate is what the calories leave, saturated fat a share of them.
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
// 14 g per 1,000 kcal, 25 g at least (EFSA, WHO); more than 45 is beyond what was studied, and hard on the gut.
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
// Inside the European range of 20 to 35 % of energy: fat is needed for its essential acids and the vitamins A, D, E and K.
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
// In a small target the two still have to fit: fat gives way down to 0.5 g/kg, then protein.
function fitted(energy: number, protein: number, fat: number, body: TargetBody): { protein: number; fat: number } {
  if (protein * KCAL_PER_G.protein + fat * KCAL_PER_G.fat <= energy) return { protein, fat }
  const leastFat = Math.min(fat, roundTo(0.5 * referenceWeight(body), 5))
  const lessFat = Math.max(leastFat, Math.floor((energy - protein * KCAL_PER_G.protein) / (KCAL_PER_G.fat * 5)) * 5)
  if (protein * KCAL_PER_G.protein + lessFat * KCAL_PER_G.fat <= energy) return { protein, fat: lessFat }
  return {
    protein: Math.max(0, Math.floor((energy - lessFat * KCAL_PER_G.fat) / (KCAL_PER_G.protein * 5)) * 5),
    fat: lessFat,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Grams from a split in percent of the energy.
export function splitMacros(
  energy: number,
  pct: { protein: number; carbohydrate: number; fat: number },
): Pick<MacroTargets, 'protein' | 'carbohydrate' | 'fat'> {
  return {
    protein: Math.round((energy * pct.protein) / 400),
    carbohydrate: Math.round((energy * pct.carbohydrate) / 400),
    fat: Math.round((energy * pct.fat) / 900),
  }
}
