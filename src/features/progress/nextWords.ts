import type { ReadyEnergy } from '@/contracts/energy'
import type { User } from '@/contracts/profile'
import { nextCheckIn } from '@/features/progress/data/checkInDays'
import { dayAhead } from '@/features/progress/dateWords'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

// The day of the next check-in.
export function nextWords(energy: ReadyEnergy, t: T, fmt: Fmt, user: Pick<User, 'settings'>): string | null {
  const next = nextCheckIn(energy, user)
  if (!next || next <= energy.today) return null
  return t('progress.next', { date: dayAhead(next, energy.today, fmt) })
}
