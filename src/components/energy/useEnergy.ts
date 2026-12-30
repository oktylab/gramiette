import { energy, type EnergyState } from '@/contracts/energy'
import { localISO } from '@/page/format/days'
import { useData } from '@/page/api/useData'

export function useEnergy(): EnergyState {
  return useData(energy.get, { query: { date: localISO() } })
}
