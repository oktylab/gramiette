import type { ReadyEnergy } from '@/contracts/energy'
import type { User } from '@/contracts/profile'
import { decisionOf } from '@/features/progress/checkin/decision/decisionOf'
import { nextWords } from '@/features/progress/nextWords'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

// What waits behind the row: another target, a day that looks half logged, or the next check-in.
export function checkinLine(energy: ReadyEnergy, t: T, fmt: Fmt, user: Pick<User, 'settings'>): string | null {
  const { isOpen, isChange, now, next } = decisionOf(energy)
  if (isOpen && isChange && now !== undefined) return `${fmt.energyNum(now)} → ${fmt.energy(next)}`
  return energy.lowDays.length ? t('progress.low.ask') : nextWords(energy, t, fmt, user)
}
