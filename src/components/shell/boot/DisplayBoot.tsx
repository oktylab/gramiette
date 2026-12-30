'use client'
import { useEffect } from 'react'
import { leaveWithKeyboard, stopIosFocusZoom } from '@/page/app/keyboard/focus'
import { followPhoneTheme } from '@/page/app/look/appearance'
import { applyDisplay, display } from '@/page/app/look/display'
import { Press } from '@/page/gestures/Press'

if (typeof window !== 'undefined') {
  applyDisplay(display.get())
  stopIosFocusZoom()
}

export function DisplayBoot(): null {
  useEffect(() => {
    const press = new Press()
    return () => press.stop()
  }, [])
  useEffect(() => leaveWithKeyboard(), [])
  useEffect(() => followPhoneTheme(), [])
  useEffect(() => {
    const applyAgain = (): void => {
      if (document.visibilityState === 'visible') applyDisplay(display.get())
    }
    document.addEventListener('visibilitychange', applyAgain)
    return () => document.removeEventListener('visibilitychange', applyAgain)
  }, [])
  return null
}
