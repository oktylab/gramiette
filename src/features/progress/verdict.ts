import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Verdict } from '@/domain/energy'
import type { T } from '@/i18n'
import type { User } from '@/contracts/profile'
import type { Fmt } from '@/page/format/format'
import { isAnsweredToday } from './data/checkInDays'

// kg a week
const HOLDS = 0.05
const AS_PLANNED = 0.1

// They ask for something that is already answered after a check-in, or say that it is too early for the next one.
const ANSWERED: readonly Verdict[] = ['eatLess', 'eatMore', 'tooFast', 'settling']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The answer of the check-in in a few words. All of these state what happened; they never praise and never blame.
export function verdictTitle(energy: ReadyEnergy, t: T): string {
  const { verdict } = energy.advice
  if (energy.break) return t('progress.verdict.break')
  if (isAnsweredToday(energy) && ANSWERED.includes(verdict)) return t('progress.verdict.done')
  return t(`progress.verdict.${verdict}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null while a pause runs.
export function verdictReason(energy: ReadyEnergy, t: T, fmt: Fmt, user: Pick<User, 'settings'>): string | null {
  if (energy.break) return null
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
// Two paces that would read the same are written with one more figure: otherwise nothing seems to ask for a change.
function changeReason({ trendKgPerWeek, wanted }: ReadyEnergy['rate'], t: T, fmt: Fmt): string {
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
function onTrackReason({ rate }: ReadyEnergy, now: string, t: T, fmt: Fmt): string {
  const off = Math.abs((rate.trendKgPerWeek ?? 0) - rate.wanted)
  const key = off <= AS_PLANNED ? 'progress.verdict.onTrack.why' : 'progress.verdict.near.why'
  return t(key, { rate: now, plan: pacePlanned(rate.wanted, t, fmt) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function paceNow(kgPerWeek: number | null, t: T, fmt: Fmt): string | null {
  if (kgPerWeek === null) return null
  if (Math.abs(kgPerWeek) < HOLDS) return t('progress.rate.hold')
  return t(kgPerWeek < 0 ? 'progress.rate.lose' : 'progress.rate.gain', { v: fmt.weight(Math.abs(kgPerWeek)) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pacePlanned(kgPerWeek: number, t: T, fmt: Fmt): string {
  if (Math.abs(kgPerWeek) < HOLDS) return t('progress.plan.hold')
  return t(kgPerWeek < 0 ? 'progress.plan.lose' : 'progress.plan.gain', { v: fmt.weight(Math.abs(kgPerWeek)) })
}
