'use client'
import { useEffect } from 'react'
import { bootCover } from '@/page/app/start/boot'

const USUAL_MS = 15_000

const MOST_MS = 120_000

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
