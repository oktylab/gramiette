import { useSyncExternalStore } from 'react'
import { onConnectionChange } from './onConnectionChange'

export function useOffline(): boolean {
  return useSyncExternalStore(
    onConnectionChange,
    () => !navigator.onLine,
    () => false,
  )
}
