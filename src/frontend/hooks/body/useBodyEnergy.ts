import { useSuspenseQuery } from '@tanstack/react-query'
import type { EnergyState } from '@/shared/schemas/energy/energy'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useBodyEnergy(): EnergyState {
  return useSuspenseQuery(energyQueries.state(clockCalendar.localISO())).data
}
