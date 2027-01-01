import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { User } from '@/shared/schemas/profile/profile'
import { progressDecision } from './progressDecision'
import { progressNextCheckIn } from '@/frontend/features/progress/utils/checkin/progressNextCheckIn'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressCheckinLine(
  energy: ReadyEnergy,
  t: T,
  fmt: FormatFmt,
  user: Pick<User, 'settings'>,
): string | null {
  const { isOpen, isChange, now, next } = progressDecision(energy)
  if (isOpen && isChange && now !== undefined) return `${fmt.energyNum(now)} → ${fmt.energy(next)}`
  return energy.lowDays.length ? t('progress.low.ask') : progressNextCheckIn(energy, t, fmt, user)
}
