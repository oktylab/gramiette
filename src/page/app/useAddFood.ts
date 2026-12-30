import { useSyncExternalStore } from 'react'
import { usePath } from '@/page/address/usePath'
import { type AddAsked, addFood } from './addFood'

export function useAddFood(): AddAsked | null {
  const path = usePath()
  const asked = useSyncExternalStore(addFood.subscribe, addFood.now, () => null)
  return asked?.on === path ? asked : null
}
