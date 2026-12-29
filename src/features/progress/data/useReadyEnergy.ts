import type { ReadyEnergy } from '@/contracts/energy'
import { useEnergy } from './useEnergy'

// Null until the answer is there, and as long as the facts the model needs are missing.
export function useReadyEnergy(): ReadyEnergy | null {
  const { data } = useEnergy()
  return data?.ready ? data : null
}
