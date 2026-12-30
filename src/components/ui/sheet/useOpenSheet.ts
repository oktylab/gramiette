import { createContext, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { holdPage } from '@/page/gestures/pages/hold'
import { openThings } from '@/page/gestures/pages/openThings'
import { SheetMotion } from './SheetMotion'
import { stayAboveKeyboard } from './stayAboveKeyboard'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

interface SheetRefs {
  sheetRef: RefObject<HTMLDivElement | null>
  scrimRef: RefObject<HTMLDivElement | null>
}

export const SheetSlot = createContext<HTMLElement | null>(null)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useOpenSheet(open: boolean, onClose: () => void, isBeside: boolean): SheetRefs {
  const sheetRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const motionRef = useRef<SheetMotion | null>(null)
  const isHere = useRef(false)
  const latest = useRef(onClose)
  useEffect(() => {
    latest.current = onClose
  }, [onClose])

  useLayoutEffect(() => {
    const sheet = sheetRef.current
    const scrim = scrimRef.current
    if (!open || !sheet || !scrim) return
    motionRef.current = new SheetMotion(sheet, scrim, () => latest.current())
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function keepFocusIn(sheet: HTMLElement, close: () => void): () => void {
  const onKey = (event: KeyboardEvent): void => {
    if ([...document.querySelectorAll('.sheet[role=dialog]')].at(-1) !== sheet) return
    if (event.key === 'Escape') close()
    if (event.key !== 'Tab') return
    const next = wrapped(sheet, event.shiftKey)
    if (!next) return
    event.preventDefault()
    next.focus()
  }
  document.addEventListener('keydown', onKey)
  if (!sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true })
  return () => document.removeEventListener('keydown', onKey)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wrapped(sheet: HTMLElement, isBackwards: boolean): HTMLElement | null {
  const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
  const first = items.at(0)
  const last = items.at(-1)
  const now = document.activeElement
  if (!first || !last) return sheet
  if (!sheet.contains(now)) return isBackwards ? last : first
  if (isBackwards) return now === first || now === sheet ? last : null
  return now === last ? first : null
}
