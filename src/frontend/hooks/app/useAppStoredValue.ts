import { useSyncExternalStore } from 'react'
import { storagePhone } from '@/frontend/services/storage/StoragePhone'
import type { StorageStoredValue } from '@/frontend/services/storage/StorageStoredValue'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useAppStoredValue<T extends object>(stored: StorageStoredValue<T>): T {
  return useSyncExternalStore(storagePhone.subscribe, stored.get, stored.atStart)
}
