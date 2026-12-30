'use client'
import { useEffect } from 'react'
import { followPhoneTheme } from '@/page/app/look/appearance'
import { applyDisplay, display } from '@/page/app/look/display'
import { stopIosFocusZoom } from '@/page/app/keyboard/focusZoom'
import { leaveWithKeyboard } from '@/page/app/keyboard/leaveWithKeyboard'
import { Press } from '@/page/gestures/Press'

if (typeof window !== 'undefined') {
  applyDisplay(display.get())
  stopIosFocusZoom()
}

// Text size, motion and what a finger sees when it presses. The script in <head> set the size for the first paint.
export function DisplayBoot(): null {
  useEffect(() => {
    const press = new Press()
    return () => press.stop()
  }, [])
  useEffect(() => leaveWithKeyboard(), [])
  useEffect(() => followPhoneTheme(), [])
  useEffect(() => {
    // The text size of the phone can change while the app is in the background.
    const applyAgain = (): void => {
      if (document.visibilityState === 'visible') applyDisplay(display.get())
    }
    document.addEventListener('visibilitychange', applyAgain)
    return () => document.removeEventListener('visibilitychange', applyAgain)
  }, [])
  return null
}
