import { energyConfig } from '@/config/settings/energy'
import type { EnergyState } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import type { User } from '@/contracts/profile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Taken or not: what the engine would say next waits for the following check-in.
export function isAnsweredToday(energy: EnergyState): boolean {
  return energy.last?.date === energy.today
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null when check-ins are switched off, today or earlier when it is time.
export function nextCheckIn(energy: EnergyState, user: Pick<User, 'settings'>): string | null {
  const { checkInEvery } = energyConfig(user.settings.energyModel)
  if (!checkInEvery) return null
  const from = energy.last?.date ?? energy.goal?.startedOn
  return from ? addDays(from, checkInEvery) : energy.today
}
