import type { EnergySettings } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { MACROS } from '@/config/energy/macros'
import { CHECK_IN } from '@/config/energy/checkIn'
import { kilos } from '@/features/you/targets/targetWhy'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { round10 } from '@/rules/energy/propose'

interface Now {
  t: T
  fmt: Fmt
  values: EnergySettings
  /** what is worked out now; null while it is not known */
  energy: ReadyEnergy | null
  trainings: number
}

type Setting = keyof EnergySettings

const WHY: Record<Setting, (now: Now) => string | null> = {
  resting: restingWhy,
  useWaist: ({ t }) => t('you.set.useWaist.why'),
  floorMale: ({ t }) => t('you.set.floor.why'),
  floorFemale: ({ t }) => t('you.set.floor.why'),
  maxDeficit: ({ t, fmt, values, energy }) =>
    energy && t('you.set.maxDeficit.why', { kcal: fmt.energy(round10(energy.burn.maintenance * values.maxDeficit)) }),
  onChange: ({ t }) => t('you.set.onChange.why'),
  proteinBasis: basisWhy,
  proteinPerKg: proteinWhy,
  fatPerKg: ({ t }) => t('you.set.fatPerKg.why'),
  checkInEvery: ({ t }) => t('you.set.checkInEvery.why'),
  holdEarly: ({ t }) => t('you.set.holdEarly.why', { n: Math.round(CHECK_IN.settleDays / 7) }),
  logCheck: ({ t }) => t('you.set.logCheck.why'),
  lowDayShare: ({ t }) => t('you.set.lowDayShare.why'),
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a setting does, in one line, with the number it gives now where there is one.
export function mathsWhy(id: Setting, now: Now): string | null {
  return WHY[id](now)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function restingWhy({ t, fmt, energy }: Now): string | null {
  if (!energy) return null
  const { kcal, formula } = energy.burn.resting
  if (formula === 'measured') return t('you.set.resting.measured.why', { kcal: fmt.energy(kcal) })
  return t('you.set.resting.why', { kcal: fmt.energy(kcal), formula: t(`you.set.resting.${formula}`) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function basisWhy({ t, fmt, values, energy }: Now): string | null {
  if (!energy) return null
  const { protein, weightKg } = energy.ruled.reasons
  if (protein.basis !== values.proteinBasis) return null
  return t('you.set.proteinBasis.why', { kg: kilos(protein.kg, { fmt }), weight: kilos(weightKg, { fmt }) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Gaining, the rate is the same whether someone trains or not.
function proteinWhy({ t, values, energy, trainings }: Now): string | null {
  if (values.proteinPerKg !== null || energy?.goal?.kind === 'gain') return null
  return trainings >= MACROS.trainsFrom
    ? t('you.set.proteinPerKg.trains.why', { n: trainings })
    : t('you.set.proteinPerKg.why', { n: MACROS.trainsFrom })
}
