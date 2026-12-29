import { useSyncExternalStore } from 'react'
import { isWide } from './isWide'
import { onWideChange } from './onWideChange'

export function useWide(): boolean {
  return useSyncExternalStore(onWideChange, isWide, () => false)
}
