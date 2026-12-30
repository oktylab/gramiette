import type { ReadyEnergy } from '@/contracts/energy'
import { useEnergy } from './useEnergy'

// Null as long as the facts the model needs are missing.
export function useReadyEnergy(): ReadyEnergy | null {
  const state = useEnergy()
  return state.ready ? state : null
}
