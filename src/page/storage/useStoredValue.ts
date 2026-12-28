import { useSyncExternalStore } from 'react'
import { phoneStorage } from './phoneStorage'
import type { StoredValue } from './StoredValue'

export function useStoredValue<T extends object>(stored: StoredValue<T>): T {
  return useSyncExternalStore(phoneStorage.subscribe, stored.get, stored.atStart)
}
