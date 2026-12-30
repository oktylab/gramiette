import type { FingerSpeed } from './FingerSpeed'

export const SLOP_PX = 8

const MOST = 36

const SOON = 1.6

const TAPPED = 'button, a[href], [role="button"], [role="switch"], summary, [data-press]'

const FIELD = 'input, select, textarea, label'

const SWITCH_ROW = '.lrow'

const SLIDES = '.seg > *, #bar > .tab'

const ROW_FROM_PX = 200

const ROW_SHARE = 0.9

export interface SideDrag {
  pointer: number
  x: number
  y: number
  from: number
  isSideways: boolean
  speed: FingerSpeed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function capturePointer(el: Element, pointer: number): void {
  try {
    el.setPointerCapture(pointer)
  } catch {}
}

export const leanOf = (by: number): number => -Math.sign(by) * MOST * (1 - Math.exp(-SOON * Math.abs(by)))

const isOff = (el: Element): boolean => el.matches(':disabled, [aria-disabled="true"]')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function switchOf(target: Element): { row: HTMLElement; toggle: HTMLElement } | null {
  const row = target.closest<HTMLElement>(SWITCH_ROW)
  const toggle = row?.querySelector<HTMLElement>(':scope > .switch')
  if (!row || !toggle || isOff(toggle)) return null
  const control = target.closest(`${TAPPED}, ${FIELD}`)
  return !control || control === toggle ? { row, toggle } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pressable(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null
  const el = switchOf(target)?.row ?? target.closest<HTMLElement>(TAPPED)
  if (!el || isOff(el)) return null
  return el.matches('.frow-b') ? el.closest<HTMLElement>('.frow') : el
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lookOf(el: HTMLElement): 'ink' | 'dim' | 'aim' {
  if (el.matches(SLIDES)) return 'aim'
  const { backgroundColor, borderTopLeftRadius } = getComputedStyle(el)
  if (backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(borderTopLeftRadius) > 0) return 'ink'
  const isRow = el.offsetWidth > ROW_FROM_PX && el.offsetWidth >= (el.parentElement?.clientWidth ?? 0) * ROW_SHARE
  return isRow ? 'ink' : 'dim'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sideCopy(el: HTMLElement, at: number): HTMLElement | null {
  const copy = el.cloneNode(true)
  if (!(copy instanceof HTMLElement)) return null
  copy.removeAttribute('id')
  copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'))
  copy.setAttribute('aria-hidden', 'true')
  copy.inert = true
  copy.style.cssText = `position:absolute;top:0;left:0;width:${el.offsetWidth}px;margin:0;transform:translateX(${at}px)`
  return copy
}
