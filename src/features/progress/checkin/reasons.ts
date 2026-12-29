import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Verdict } from '@/domain/energy'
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
// Why the verdict is what it is: a target on the wrong side of the burn, food that left the target, else the scale. After
// it what holds the number back.
export function reasons(energy: ReadyEnergy, days: HistoryDay[], { t, fmt, user }: Reader): string[] {
  return [
    sideReason(energy, t) ?? gapReason(energy, days, { t, fmt, user }) ?? verdictReason(energy, t, fmt, user),
    ...noteReasons(energy, t),
  ].filter((reason) => reason !== null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Somebody who wants to lose cannot do it on a target above what they burn, however well they keep to it.
function sideReason({ advice, burn, current, pace }: ReadyEnergy, t: T): string | null {
  if (current?.energy === undefined) return null
  const over = current.energy - burn.kcal
  if (advice.verdict === 'eatLess' && pace.kgPerWeek < 0 && over > 0) return t('progress.side.over.why')
  if (advice.verdict === 'eatMore' && pace.kgPerWeek > 0 && over < 0) return t('progress.side.under.why')
  return null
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
// A safety limit is only the reason when it decided the number.
function noteReasons({ advice }: ReadyEnergy, t: T): string[] {
  return advice.notes
    .filter((note) => note !== 'longDiet')
    .filter((note) => note !== advice.plan.limit || advice.because === 'limit')
    .map((note) => t(`progress.note.${note}.why`))
}
