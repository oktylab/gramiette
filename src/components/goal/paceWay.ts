import type { ReadyEnergy } from '@/contracts/energy'

// What one pace comes to.
export interface PaceWay
  extends Pick<ReadyEnergy['forecast'], 'date' | 'stop'>, Pick<ReadyEnergy['advice']['plan'], 'limit' | 'warnings'> {
  kcal: number
  /** below 0 when losing */
  kgPerWeek: number
}
