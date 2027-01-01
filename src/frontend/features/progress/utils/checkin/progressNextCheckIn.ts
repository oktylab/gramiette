import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { EnergyState, ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { User } from '@/shared/schemas/profile/profile'
import { addDays, daysBetween } from '@/shared/utils/days'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nextCheckIn(energy: EnergyState, user: Pick<User, 'settings'>): string | null {
  const { checkInEvery } = energyConfig(user.settings.energyModel)
  if (!checkInEvery) return null
  const from = energy.last?.date ?? energy.goal?.startedOn
  return from ? addDays(from, checkInEvery) : energy.today
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dayAhead(date: string, today: string, fmt: FormatFmt): string {
  const left = daysBetween(today, date)
  return fmt.date(date, left >= 0 && left < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function progressNextCheckIn(
  energy: ReadyEnergy,
  t: T,
  fmt: FormatFmt,
  user: Pick<User, 'settings'>,
): string | null {
  const next = nextCheckIn(energy, user)
  if (!next || next <= energy.today) return null
  return t('progress.next', { date: dayAhead(next, energy.today, fmt) })
}
