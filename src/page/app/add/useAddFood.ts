import { useSyncExternalStore } from 'react'
import { type AddAsked, addFood } from './addFood'
import { usePath } from '@/page/address/usePath'

// Null while the sheet that adds food is not open on this page.
export function useAddFood(): AddAsked | null {
  const path = usePath()
  const asked = useSyncExternalStore(addFood.subscribe, addFood.asked, () => null)
  return asked?.on === path ? asked : null
}
