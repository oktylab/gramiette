import { energy, type EnergyState } from '@/contracts/energy'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'

export function useEnergy(): EnergyState {
  return useData(energy.get, { query: { date: localISO() } })
}
