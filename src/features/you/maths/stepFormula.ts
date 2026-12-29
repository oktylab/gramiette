import type { EnergyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import { KCAL_PER_G } from '@/domain/macros'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { kcalPerKg } from '@/rules/energy/burn'
import { eatNow } from './eatNow'
import type { StepId } from './steps'

interface Asked {
  state: ReadyEnergy
  /** what the calories come to, by the rules alone */
  ruled: ReadyEnergy['ruled']
  trainingDays: number
  cfg: EnergyConfig
  t: T
  fmt: Fmt
}

type Kind = Exclude<StepId, 'learned'>

const FORMULA: Record<Kind, (asked: Asked) => string | null> = {
  resting,
  activity: ({ state: { burn }, fmt }) => {
    const level = burn.pal - burn.training / burn.resting.kcal
    return `${fmt.num(burn.resting.kcal, 0)} × (${fmt.num(level, 2)} − 1)`
  },
  training: ({ state: { burn }, trainingDays, cfg, t, fmt }) =>
    burn.recorded?.isEnough
      ? t('you.how.training.recorded', { kcal: fmt.energy(burn.training) })
      : `${fmt.num(burn.resting.kcal, 0)} × ${fmt.num(cfg.palTraining, 2)} × ${trainingDays}`,
  follow: ({ cfg, t, fmt }) => t('you.how.follow.formula', { pct: fmt.num(cfg.intakeFollow * 100, 0) }),
  pace,
  held,
  protein: ({ ruled, fmt }) => {
    const { perKg, kg, extra } = ruled.reasons.protein
    return `${fmt.num(perKg, 2)} g × ${fmt.num(kg, 1)} kg${extra ? ` + ${extra} g` : ''}`
  },
  fat: ({ ruled, fmt }) => `${fmt.num(ruled.reasons.fat.perKg, 2)} g × ${fmt.num(ruled.reasons.fat.kg, 1)} kg`,
  carbohydrate: ({ ruled: { targets }, fmt }) => {
    const { energy = 0, protein = 0, fat = 0 } = targets
    const [ofProtein, ofFat] = [`${KCAL_PER_G.protein} × ${protein}`, `${KCAL_PER_G.fat} × ${fat}`]
    return `(${fmt.num(energy, 0)} − ${ofProtein} − ${ofFat}) ÷ ${KCAL_PER_G.carbohydrate}`
  },
  fibre: ({ ruled, cfg, fmt }) =>
    `${cfg.fibrePer1000} g × ${fmt.num(ruled.targets.energy ?? 0, 0)} ÷ ${fmt.num(1000, 0)}`,
  water: ({ ruled, fmt }) => {
    const { perKg, kg, training, extra } = ruled.reasons.water
    const more = [training, extra].filter(Boolean).map((ml) => ` + ${ml} ml`)
    return `${perKg} ml × ${fmt.num(kg, 1)} kg${more.join('')}`
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One step of the sum with the person's own figures, in kcal and kg as the studies have it.
export function stepFormula(id: Kind, asked: Asked): string | null {
  return FORMULA[id](asked)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function resting({ state, t, fmt }: Asked): string | null {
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
// Less burn follows less food, so the cut is larger than the gap that is wanted.
function pace({ state: { advice, body }, cfg, t, fmt }: Asked): string | null {
  const { kgPerWeek } = advice.plan
  if (Math.abs(kgPerWeek) < 0.005) return null
  const inKg = kcalPerKg(body.fatKg, kgPerWeek > 0, cfg)
  const share = fmt.num(1 - cfg.intakeFollow, 2)
  return `${fmt.num(Math.abs(kgPerWeek), 2)} kg × ${fmt.num(inKg, 0)} ${t('you.how.perKg')} ÷ ${DAYS_A_WEEK} ÷ ${share}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The part of the way that waits for the next check-in.
function held({ state, fmt }: Asked): string | null {
  const { from } = eatNow(state)
  if (from === null) return null
  const { trust, plan } = state.advice
  return `${fmt.num((1 - trust) * 100, 0)} % × (${fmt.num(from, 0)} − ${fmt.num(plan.kcal, 0)})`
}
