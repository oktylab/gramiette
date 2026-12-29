import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Verdict } from '@/domain/energy'
import { isAnsweredToday } from '@/features/progress/data/checkInDays'
import type { HistoryDay } from '@/features/progress/data/useHistory'
import { verdictReason } from '@/features/progress/verdict'
import type { T } from '@/i18n'
import type { User } from '@/contracts/profile'
import type { Fmt } from '@/page/format/format'
import { intakeGap } from './intakeGap'

const TOO_EARLY: readonly Verdict[] = ['learning', 'settling']

interface Reader {
  t: T
  fmt: Fmt
  user: Pick<User, 'settings'>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What stands behind the verdict, the main reason first.
export function reasons(energy: ReadyEnergy, days: HistoryDay[], { t, fmt, user }: Reader): string[] {
  return [
    verdictReason(energy, t, fmt, user),
    gapReason(energy, days, { t, fmt, user }),
    stepReason(energy, t, fmt),
    ...noteReasons(energy, t),
  ].filter((reason) => reason !== null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function gapReason(energy: ReadyEnergy, days: HistoryDay[], { t, fmt, user }: Reader): string | null {
  if (energy.break || TOO_EARLY.includes(energy.advice.verdict)) return null
  const gap = intakeGap(energy, days, energyConfig(user.settings.energyModel).window)
  if (gap === null) return null
  return t(gap > 0 ? 'progress.gap.over.why' : 'progress.gap.under.why', { v: fmt.energy(Math.abs(gap)) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stepReason(energy: ReadyEnergy, t: T, fmt: Fmt): string | null {
  const { because, energy: now, plan } = energy.advice
  if (because !== 'step' || energy.break || isAnsweredToday(energy)) return null
  return t('progress.step.why', { now: fmt.energy(now), goal: fmt.energy(plan.target) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A safety limit is only the reason when it decided the number.
function noteReasons({ advice }: ReadyEnergy, t: T): string[] {
  return advice.notes
    .filter((note) => note !== 'longDiet')
    .filter((note) => note !== advice.plan.limit || advice.because === 'limit')
    .map((note) => t(`progress.note.${note}.why`))
}
