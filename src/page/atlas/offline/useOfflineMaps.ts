import { useSyncExternalStore } from 'react'
import { type Offline, offlineMaps } from './OfflineMaps'

const NONE: Offline = { maps: [], going: null, waiting: [] }

export function useOfflineMaps(): Offline {
  return useSyncExternalStore(offlineMaps.subscribe, offlineMaps.now, () => NONE)
}
