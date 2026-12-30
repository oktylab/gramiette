import { useEnergy } from '@/components/energy/useEnergy'
import type { ReadyEnergy } from '@/contracts/energy'

export function useReadyEnergy(): ReadyEnergy | null {
  const state = useEnergy()
  return state.ready ? state : null
}
