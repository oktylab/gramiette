'use client'
import { useEffect } from 'react'
import { leaveWithKeyboard, stopIosFocusZoom } from '@/frontend/features/shell/services/shellFocus'
import { followPhoneTheme } from '@/frontend/services/look/lookAppearance'
import { applyDisplay } from '@/frontend/services/look/lookDisplay'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { ShellPress } from '@/frontend/features/shell/services/ShellPress'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
if (typeof window !== 'undefined') {
  applyDisplay(storageValues.display.get())
  stopIosFocusZoom()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellDisplayBootProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellDisplayBoot(_props: ShellDisplayBootProps): null {
  useEffect(() => {
    const press = new ShellPress()
    return () => press.stop()
  }, [])
  useEffect(() => leaveWithKeyboard(), [])
  useEffect(() => followPhoneTheme(), [])
  useEffect(() => {
    const applyAgain = (): void => {
      if (document.visibilityState === 'visible') applyDisplay(storageValues.display.get())
    }
    document.addEventListener('visibilitychange', applyAgain)
    return () => document.removeEventListener('visibilitychange', applyAgain)
  }, [])
  return null
}
