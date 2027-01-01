////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiLeaveCopy(el: HTMLElement, leavingMs: number): HTMLElement | null {
  const copy = el.cloneNode(true)
  if (!(copy instanceof HTMLElement)) return null
  copy.dataset.closing = ''
  copy.removeAttribute('role')
  copy.setAttribute('aria-hidden', 'true')
  copy.inert = true
  document.body.append(copy)
  window.setTimeout(() => copy.remove(), leavingMs)
  return copy
}
