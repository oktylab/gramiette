import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import type { User } from '@/contracts/profile'
import { addDays } from '@/domain/days'
import type { Verdict } from '@/domain/energy'
import { mean, round10 } from '@/domain/numbers'
import type { HistoryDay } from '@/features/progress/history/useHistory'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/makeFormat'
import { verdictReason } from './verdict'

const NOTICEABLE = 0.1

const LEAST_DAYS = 5

const TOO_EARLY: readonly Verdict[] = ['learning', 'settling']

interface Reader {
  t: T
  fmt: Fmt
  user: Pick<User, 'settings'>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function intakeGap(
  { points, today }: Pick<ReadyEnergy, 'points' | 'today'>,
  days: Pick<HistoryDay, 'date' | 'targets'>[],
  windowDays: number,
): number | null {
  const from = addDays(today, -windowDays)
  const targetOf = new Map(days.map((day) => [day.date, day.targets?.energy]))
  const counted = points.flatMap(({ date, intake }) => {
    const target = targetOf.get(date)
    return date >= from && intake !== null && target ? [{ off: intake - target, target }] : []
  })
  if (counted.length < LEAST_DAYS) return null
  const off = mean(counted.map((day) => day.off))
  const target = mean(counted.map((day) => day.target))
  return Math.abs(off) > target * NOTICEABLE ? round10(off) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function reasons(energy: ReadyEnergy, days: HistoryDay[], { t, fmt, user }: Reader): string[] {
  return [
    sideReason(energy, t) ?? gapReason(energy, days, { t, fmt, user }) ?? verdictReason(energy, t, fmt, user),
    ...noteReasons(energy, t),
  ].filter((reason) => reason !== null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  if (TOO_EARLY.includes(energy.advice.verdict)) return null
  const gap = intakeGap(energy, days, energyConfig(user.settings.energyModel).window)
  if (gap === null) return null
  return t(gap > 0 ? 'progress.gap.over.why' : 'progress.gap.under.why', { v: fmt.energy(Math.abs(gap)) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function noteReasons({ advice }: ReadyEnergy, t: T): string[] {
  return advice.notes
    .filter((note) => note !== advice.plan.limit || advice.because === 'limit')
    .map((note) => t(`progress.note.${note}.why`))
}
