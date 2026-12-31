import { createContext, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { navigationPageHold } from '@/frontend/services/navigation/NavigationPageHold'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { GestureSheetMotion } from '@/frontend/services/gestures/GestureSheetMotion'
import { uiKeepFocus } from '@/frontend/services/ui/uiKeepFocus'
import { uiStayAboveKeyboard } from '@/frontend/services/ui/uiStayAboveKeyboard'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SheetRefs {
  sheetRef: RefObject<HTMLDivElement | null>
  scrimRef: RefObject<HTMLDivElement | null>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UiSheetSlot = createContext<HTMLElement | null | undefined>(undefined)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiOpenSheet(open: boolean, onClose: () => void, isBeside: boolean): SheetRefs {
  const sheetRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const motionRef = useRef<GestureSheetMotion | null>(null)
  const isHere = useRef(false)
  const latest = useRef(onClose)
  useEffect(() => {
    latest.current = onClose
  }, [onClose])

  useLayoutEffect(() => {
    const sheet = sheetRef.current
    const scrim = scrimRef.current
    if (!open || !sheet || !scrim) return
    motionRef.current = new GestureSheetMotion(sheet, scrim, () => latest.current())
    motionRef.current.rise()
    isHere.current = true
    return () => {
      isHere.current = false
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
      navigationLayers.add(close),
      ...(isBeside ? [] : [uiKeepFocus(sheet, close), navigationPageHold.hold()]),
      uiStayAboveKeyboard(sheet),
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
