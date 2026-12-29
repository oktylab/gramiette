import { useSyncExternalStore } from 'react'
import { onConnectionChange } from './onConnectionChange'

// The network can be gone; whether a server answers is another question.
export function useOffline(): boolean {
  return useSyncExternalStore(
    onConnectionChange,
    () => !navigator.onLine,
    () => false,
  )
}
