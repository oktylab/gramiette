import { MACROS } from '@/shared/config/energy/macros'
import { ENERGY, type EnergySettings } from '@/shared/config/settings/energy'
import type { GoalKind } from '@/shared/enums/goals'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { ProfileInput, User } from '@/shared/schemas/profile/profile'
import { energyConfig, type EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { proteinRate } from '@/shared/calculations/energy/macroTargets'
import type { MessageKey } from '@/shared/i18n/language/translator'
import { youMaths } from '@/shared/i18n/messages/settings/maths'
import type { YouNow, YouSetting } from '@/frontend/features/you/schemas/youSettings'
import { kilos } from '@/frontend/features/you/utils/plan/youTargetWhy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface EnergyNow extends YouNow {
  energy: ReadyEnergy | null
  goal: GoalKind
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energySetting(id: keyof EnergySettings, now: EnergyNow): YouSetting {
  const { t, user, goal } = now
  const values = energyConfig(user.settings.energyModel)
  const line = { id, title: t(`you.set.${id}`), about: aboutSetting(id, values, now) }
  const saves = (value: string | number | null): ProfileInput =>
    energyChange(user, ENERGY.schema.parse({ [id]: value }))
  switch (id) {
    case 'resting':
    case 'proteinBasis':
      return {
        ...line,
        kind: 'choice',
        value: values[id],
        options: ENERGY.specs[id].options.map((value) => ({
          value,
          label: said(now, `you.set.${id}.${value}`) ?? value,
          subtitle: said(now, `you.set.${id}.${value}.why`),
          saves: value === values[id] ? null : saves(value),
        })),
      }
    case 'proteinPerKg': {
      const trains = (user.trainingDays ?? 0) >= values.trainsFrom
      const automatic = proteinRate(goal, trains, values.proteinBasis)
      return { ...line, kind: 'number', spec: ENERGY.specs[id], value: values[id], automatic, saves }
    }
    case 'fatPerKg':
      return { ...line, kind: 'number', spec: ENERGY.specs[id], value: values[id], automatic: values.fatAuto, saves }
    case 'checkInEvery':
      return { ...line, kind: 'number', spec: ENERGY.specs[id], value: values[id], saves }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function energyChange({ settings }: Pick<User, 'settings'>, change: Partial<EnergySettings>): ProfileInput {
  return { settings: { energyModel: ENERGY.changed({ ...energyConfig(settings.energyModel), ...change }) } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function aboutSetting(id: keyof EnergySettings, values: EnergyConfig, now: EnergyNow): string | null {
  const { t, energy } = now
  switch (id) {
    case 'resting':
      return energy && restingWhy(energy, now)
    case 'proteinBasis':
      return energy && basisWhy(energy, values, now)
    case 'proteinPerKg':
      return proteinWhy(values, now)
    case 'fatPerKg':
    case 'checkInEvery':
      return t(`you.set.${id}.why`)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function restingWhy({ burn }: ReadyEnergy, { t, fmt }: EnergyNow): string {
  const { kcal, formula } = burn.resting
  if (formula === 'measured') return t('you.set.resting.measured.why', { kcal: fmt.energy(kcal) })
  return t('you.set.resting.why', { kcal: fmt.energy(kcal), formula: t(`you.set.resting.${formula}`) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function basisWhy({ ruled }: ReadyEnergy, values: EnergyConfig, { t, fmt }: EnergyNow): string | null {
  const { protein, weightKg } = ruled.reasons
  if (protein.basis !== values.proteinBasis) return null
  return t('you.set.proteinBasis.why', { kg: kilos(protein.kg, { fmt }), weight: kilos(weightKg, { fmt }) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function proteinWhy(values: EnergyConfig, { t, user, energy }: EnergyNow): string | null {
  if (values.proteinPerKg !== null || energy?.goal?.kind === 'gain') return null
  const trainings = user.trainingDays ?? 0
  return trainings >= MACROS.trainsFrom
    ? t('you.set.proteinPerKg.trains.why', { n: trainings })
    : t('you.set.proteinPerKg.why', { n: MACROS.trainsFrom })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function said({ t }: EnergyNow, key: string): string | undefined {
  return isKey(key) ? t(key) : undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isKey(key: string): key is Extract<MessageKey, keyof typeof youMaths> {
  return Object.hasOwn(youMaths, key)
}
