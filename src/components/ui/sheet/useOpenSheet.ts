import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { holdPage } from '@/page/gestures/pages/holdPage'
import { openThings } from '@/page/gestures/pages/openThings'
import { keepFocusIn } from './keepFocusIn'
import { SheetMotion } from './SheetMotion'
import { stayAboveKeyboard } from './stayAboveKeyboard'

interface SheetRefs {
  sheetRef: RefObject<HTMLDivElement | null>
  scrimRef: RefObject<HTMLDivElement | null>
}

export function useOpenSheet(open: boolean, onClose: () => void, isBeside: boolean): SheetRefs {
  const sheetRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const motionRef = useRef<SheetMotion | null>(null)
  const isHere = useRef(false)
  const latest = useRef(onClose)
  useEffect(() => {
    latest.current = onClose
  }, [onClose])

  // It rises before it is first painted.
  useLayoutEffect(() => {
    const sheet = sheetRef.current
    const scrim = scrimRef.current
    if (!open || !sheet || !scrim) return
    motionRef.current = new SheetMotion(sheet, scrim, () => latest.current())
    motionRef.current.rise()
    isHere.current = true
    return () => {
      isHere.current = false
      // A tab that is hidden keeps its state, but a sheet left open there must not come back with it. When React sets
      // it up again at once, as it does while developing, it never left.
      window.setTimeout(() => {
        if (isHere.current || !sheet.isConnected) return
        sheet.style.display = 'none'
        scrim.style.display = 'none'
        latest.current()
      })
    }
  }, [open])

  useEffect(() => {
    const sheet = sheetRef.current
    const motion = motionRef.current
    if (!open || !sheet || !motion) return
    const close = (): void => latest.current()
    const before = document.activeElement
    const undo = [
      openThings.add(close),
      ...(isBeside ? [] : [keepFocusIn(sheet, close), holdPage()]),
      stayAboveKeyboard(sheet),
      motion.followFinger(),
    ]
    return () => {
      undo.forEach((stop) => stop())
      motion.leave()
      if (before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [open, isBeside])

  return { sheetRef, scrimRef }
}
