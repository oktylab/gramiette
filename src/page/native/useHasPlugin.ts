import { useSyncExternalStore } from 'react'
import { hasPlugin } from './bridge'

export const useHasPlugin = (name: string): boolean =>
  useSyncExternalStore(
    pluginsNeverChange,
    () => hasPlugin(name),
    () => false,
  )

function pluginsNeverChange(): () => void {
  return () => undefined
}
