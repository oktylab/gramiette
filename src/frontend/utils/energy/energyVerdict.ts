import { CHECK_IN } from '@/shared/config/energy/checkIn'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { EnergyState, ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { User } from '@/shared/schemas/profile/profile'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isAnsweredToday(energy: EnergyState): boolean {
  return energy.last?.date === energy.today
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function verdictTitle(energy: ReadyEnergy, t: T): string {
  const { verdict } = energy.advice
  if (isAnsweredToday(energy) && ['eatLess', 'eatMore', 'tooFast', 'settling'].includes(verdict))
    return t('progress.verdict.done')
  return t(`progress.verdict.${verdict}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function verdictReason(energy: ReadyEnergy, t: T, fmt: FormatFmt, user: Pick<User, 'settings'>): string | null {
  const now = paceNow(energy.rate.trendKgPerWeek, t, fmt)
  switch (energy.advice.verdict) {
    case 'learning':
      return null
    case 'settling': {
      const { settleDays } = energyConfig(user.settings.energyModel)
      return t('progress.verdict.settling.why', { n: Math.round(settleDays / 7) })
    }
    case 'water':
      return t('progress.verdict.water.why')
    case 'reached':
      return t('progress.verdict.reached.why', { v: fmt.weight(energy.body.trendKg) })
    case 'tooFast':
      return now && t('progress.verdict.tooFast.why', { rate: now })
    case 'onTrack':
      return now && onTrackReason(energy, now, t, fmt)
    case 'eatLess':
    case 'eatMore':
      return now && changeReason(energy.rate, t, fmt)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function changeReason({ trendKgPerWeek, wanted }: ReadyEnergy['rate'], t: T, fmt: FormatFmt): string {
  const written = [trendKgPerWeek ?? 0, wanted].map((kg) => fmt.weight(Math.abs(kg)))
  const isClose = written[0] === written[1]
  const weight = (kg: number): string => `${fmt.num(fmt.weightValue(kg), 2)} ${fmt.weightUnit}`
  const as = isClose ? { ...fmt, weight } : fmt
  return t('progress.verdict.change.why', {
    rate: paceNow(trendKgPerWeek, t, as) ?? '',
    plan: pacePlanned(wanted, t, as),
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function onTrackReason({ rate }: ReadyEnergy, now: string, t: T, fmt: FormatFmt): string {
  const off = Math.abs((rate.trendKgPerWeek ?? 0) - rate.wanted)
  const key = off <= CHECK_IN.asPlanned ? 'progress.verdict.onTrack.why' : 'progress.verdict.near.why'
  return t(key, { rate: now, plan: pacePlanned(rate.wanted, t, fmt) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function paceNow(kgPerWeek: number | null, t: T, fmt: FormatFmt): string | null {
  if (kgPerWeek === null) return null
  if (Math.abs(kgPerWeek) < CHECK_IN.holdsKg) return t('progress.rate.hold')
  return t(kgPerWeek < 0 ? 'progress.rate.lose' : 'progress.rate.gain', { v: fmt.weight(Math.abs(kgPerWeek)) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pacePlanned(kgPerWeek: number, t: T, fmt: FormatFmt): string {
  if (Math.abs(kgPerWeek) < CHECK_IN.holdsKg) return t('progress.plan.hold')
  return t(kgPerWeek < 0 ? 'progress.plan.lose' : 'progress.plan.gain', { v: fmt.weight(Math.abs(kgPerWeek)) })
}
