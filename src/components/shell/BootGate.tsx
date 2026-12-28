'use client'
import { useEffect } from 'react'
import { bootBar } from '@/page/app/bootBar'

const USUAL_MS = 15_000
// While the app unpacks its tables.
const MOST_MS = 120_000

// Takes the boot screen away where nothing has to load, and in any case after a while.
export function BootGate(): null {
  useEffect(() => {
    if (!document.querySelector('[data-boot-wait]')) bootBar.leave()
    const usual = setTimeout(() => {
      if (!bootBar.isHeld) bootBar.leave()
    }, USUAL_MS)
    const last = setTimeout(bootBar.leave, MOST_MS)
    return () => {
      clearTimeout(usual)
      clearTimeout(last)
    }
  }, [])
  return null
}
