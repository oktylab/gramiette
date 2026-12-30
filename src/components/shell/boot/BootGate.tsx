'use client'
import { useEffect } from 'react'
import { bootCover } from '@/page/app/start/bootCover'
import { MOST_MS, USUAL_MS } from './BootGate.const'

// Takes the boot screen away where nothing has to load, and in any case after a while.
export function BootGate(): null {
  useEffect(() => {
    if (!document.querySelector('[data-boot-wait]')) bootCover.leave()
    const usual = setTimeout(() => {
      if (!bootCover.isHeld) bootCover.leave()
    }, USUAL_MS)
    const last = setTimeout(bootCover.leave, MOST_MS)
    return () => {
      clearTimeout(usual)
      clearTimeout(last)
    }
  }, [])
  return null
}
