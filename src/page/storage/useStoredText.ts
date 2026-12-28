import { useCallback, useSyncExternalStore } from 'react'
import { phoneStorage } from './phoneStorage'

export function useStoredText(key: string): [string | null, (text: string) => void] {
  const read = useCallback(() => phoneStorage.get(key), [key])
  const text = useSyncExternalStore(phoneStorage.subscribe, read, () => null)
  const write = useCallback((next: string) => phoneStorage.set(key, next), [key])
  return [text, write]
}
