import { CHECK_IN } from '@/shared/config/energy/checkIn'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { User } from '@/shared/schemas/profile/profile'
import { addDays } from '@/shared/utils/days'
import { mean, round10 } from '@/shared/utils/numbers'
import type { HistoryDay } from '@/shared/schemas/diary/history'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { verdictReason } from '@/frontend/utils/energy/energyVerdict'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Reader {
  t: T
  fmt: FormatFmt
  user: Pick<User, 'settings'>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function intakeGap(
  { points, today }: Pick<ReadyEnergy, 'points' | 'today'>,
  days: Pick<HistoryDay, 'date' | 'targets'>[],
  windowDays: number,
): number | null {
  const from = addDays(today, -windowDays)
  const targetOf = new Map(days.map((day) => [day.date, day.targets?.energy]))
  const counted = points.flatMap(({ date, intake, low }) => {
    const target = targetOf.get(date)
    return date >= from && intake !== null && !low && target ? [{ off: intake - target, target }] : []
  })
  if (counted.length < 5) return null
  const off = mean(counted.map((day) => day.off))
  const target = mean(counted.map((day) => day.target))
  return Math.abs(off) > target * CHECK_IN.noticeableGap ? round10(off) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressReasons(energy: ReadyEnergy, days: HistoryDay[], { t, fmt, user }: Reader): string[] {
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
  const { verdict } = energy.advice
  if (verdict === 'learning' || verdict === 'settling') return null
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
