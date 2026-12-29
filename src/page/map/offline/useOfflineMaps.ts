import { useSyncExternalStore } from 'react'
import { type Offline, offlineMaps } from './OfflineMaps'
import { NONE } from './useOfflineMaps.const'

export function useOfflineMaps(): Offline {
  return useSyncExternalStore(offlineMaps.subscribe, offlineMaps.now, () => NONE)
}
