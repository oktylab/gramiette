import { createContext, type RefObject, useContext, useEffect, useLayoutEffect, useRef } from 'react'
import { navigationPageHold } from '@/frontend/services/navigation/NavigationPageHold'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { UiSheetPlace } from '@/frontend/services/ui/UiSheetPlace'
import { type GestureSheetFloor, GestureSheetMotion } from '@/frontend/services/gestures/GestureSheetMotion'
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

export const UiSheetFloor = createContext<GestureSheetFloor | null>(null)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiOpenSheet(open: boolean, onClose: () => void, isBeside: boolean): SheetRefs {
  const sheetRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const motionRef = useRef<GestureSheetMotion | null>(null)
  const isHere = useRef(false)
  const placeRef = useRef<UiSheetPlace>(null)
  const latest = useRef(onClose)
  const under = useContext(UiSheetFloor)
  const floor = isBeside ? under : null
  useEffect(() => {
    latest.current = onClose
  }, [onClose])

  useLayoutEffect(() => {
    const sheet = sheetRef.current
    const scrim = scrimRef.current
    if (!open || !sheet || !scrim) return
    const place = (placeRef.current ??= new UiSheetPlace())
    const shown = place.arrive()
    if (shown === 'over') return latest.current()
    motionRef.current = new GestureSheetMotion(sheet, scrim, () => latest.current(), floor)
    motionRef.current.rise(shown === 'new')
    isHere.current = true
    return () => {
      isHere.current = false
      motionRef.current = null
      window.setTimeout(() => {
        if (!isHere.current && sheet.isConnected) place.leave(sheet, () => latest.current())
      })
    }
  }, [open, floor])

  useEffect(() => {
    const sheet = sheetRef.current
    const motion = motionRef.current
    if (!open || !sheet || !motion) return
    const close = (): void => latest.current()
    const before = document.activeElement
    const undo = [
      navigationLayers.add(close, placeRef.current?.order),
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
