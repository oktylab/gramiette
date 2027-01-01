import { shiftX } from '@/frontend/utils/gestures/gestureShift'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function gestureSideCopy(el: HTMLElement, at: number): HTMLElement | null {
  const copy = el.cloneNode(true)
  if (!(copy instanceof HTMLElement)) return null
  copy.removeAttribute('id')
  copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'))
  copy.setAttribute('aria-hidden', 'true')
  copy.inert = true
  copy.style.cssText = `position:absolute;top:0;left:0;width:${el.offsetWidth}px;margin:0;transform:${shiftX(at).transform}`
  return copy
}
