import { useCallback, useSyncExternalStore } from 'react'
import { storagePhone } from '@/frontend/services/storage/StoragePhone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useAppStoredText(key: string): [string | null, (text: string) => void] {
  const read = useCallback(() => storagePhone.get(key), [key])
  const text = useSyncExternalStore(storagePhone.subscribe, read, () => null)
  const write = useCallback((next: string) => storagePhone.set(key, next), [key])
  return [text, write]
}
