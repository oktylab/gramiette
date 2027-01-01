import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { KCAL_PER_G } from '@/shared/config/nutrients/nutrients'
import { kcalPerKg } from '@/shared/calculations/body/composition'
import type { YouStep } from '@/frontend/features/you/config/youSteps'
import type { YouWords } from '@/frontend/features/you/schemas/youSettings'
import { youEatNow } from './youEatNow'
import { isFood, type YouFoodStep } from './youSteps'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Asked extends YouWords {
  state: ReadyEnergy
  ruled: ReadyEnergy['ruled']
  trainingDays: number
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youStepFormula(id: YouStep, asked: Asked): string | null {
  if (isFood(id)) return foodFormula(id, asked)
  const { state, cfg, t, fmt } = asked
  const { burn } = state
  switch (id) {
    case 'learned':
      return null
    case 'resting':
      return restingFormula(asked)
    case 'activity': {
      const level = burn.pal - burn.training / burn.resting.kcal
      return `${fmt.num(burn.resting.kcal, 0)} × (${fmt.num(level, 2)} − 1)`
    }
    case 'training':
      return burn.recorded?.isEnough
        ? t('you.how.training.recorded', { kcal: fmt.energy(burn.training) })
        : `${fmt.num(burn.resting.kcal, 0)} × ${fmt.num(cfg.palTraining, 2)} × ${asked.trainingDays}`
    case 'follow':
      return t('you.how.follow.formula', { pct: fmt.num(cfg.intakeFollow * 100, 0) })
    case 'pace':
      return paceFormula(asked)
    case 'held':
      return heldFormula(asked)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function foodFormula(id: YouFoodStep, { ruled: { targets, reasons }, cfg, fmt }: Asked): string {
  switch (id) {
    case 'protein': {
      const { perKg, kg, extra } = reasons.protein
      return `${fmt.num(perKg, 2)} g × ${fmt.num(kg, 1)} kg${extra ? ` + ${extra} g` : ''}`
    }
    case 'fat':
      return `${fmt.num(reasons.fat.perKg, 2)} g × ${fmt.num(reasons.fat.kg, 1)} kg`
    case 'carbohydrate': {
      const { energy = 0, protein = 0, fat = 0 } = targets
      const [ofProtein, ofFat] = [`${KCAL_PER_G.protein} × ${protein}`, `${KCAL_PER_G.fat} × ${fat}`]
      return `(${fmt.num(energy, 0)} − ${ofProtein} − ${ofFat}) ÷ ${KCAL_PER_G.carbohydrate}`
    }
    case 'fibre':
      return `${cfg.fibrePer1000} g × ${fmt.num(targets.energy ?? 0, 0)} ÷ ${fmt.num(1000, 0)}`
    case 'water': {
      const { perKg, kg, training, extra } = reasons.water
      const more = [training, extra].filter(Boolean).map((ml) => ` + ${ml} ml`)
      return `${perKg} ml × ${fmt.num(kg, 1)} kg${more.join('')}`
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function restingFormula({ state, t, fmt }: Asked): string | null {
  const { terms, plus } = state.burn.resting
  if (!terms.length) return null
  const unit = { weightKg: ' kg', heightCm: ' cm', age: ` ${t('you.how.years')}`, leanKg: ` kg ${t('you.how.lean')}` }
  const parts = terms.map(({ of, factor, value }) => ({
    amount: factor,
    text: `${fmt.num(Math.abs(factor), 2)} × ${fmt.num(value, 1)}${unit[of]}`,
  }))
  const all = [...parts, { amount: plus, text: fmt.num(Math.abs(plus), 0) }]
  const signs = all.map(({ amount }, i) => {
    if (amount < 0) return '− '
    return i ? '+ ' : ''
  })
  return all.map(({ text }, i) => `${signs[i]}${text}`).join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function paceFormula({ state: { advice, body }, cfg, t, fmt }: Asked): string | null {
  const { kgPerWeek } = advice.plan
  if (Math.abs(kgPerWeek) < 0.005) return null
  const inKg = kcalPerKg(body.fatKg, kgPerWeek > 0, cfg)
  const share = fmt.num(1 - cfg.intakeFollow, 2)
  return `${fmt.num(Math.abs(kgPerWeek), 2)} kg × ${fmt.num(inKg, 0)} ${t('you.how.perKg')} ÷ 7 ÷ ${share}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heldFormula({ state, fmt }: Asked): string | null {
  const { from } = youEatNow(state)
  if (from === null) return null
  const { trust, plan } = state.advice
  return `${fmt.num((1 - trust) * 100, 0)} % × (${fmt.num(from, 0)} − ${fmt.num(plan.kcal, 0)})`
}
