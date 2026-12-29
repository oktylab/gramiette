// What closes leaves on the screen instead of vanishing. React has already taken the real one out, and its parent may be
// gone too, so a copy nobody can reach makes the exit and is thrown away.
export function leaveCopy(el: HTMLElement, leavingMs: number): HTMLElement | null {
  const copy = el.cloneNode(true)
  if (!(copy instanceof HTMLElement)) return null
  copy.classList.add('closing')
  copy.removeAttribute('role')
  copy.setAttribute('aria-hidden', 'true')
  copy.inert = true
  document.body.append(copy)
  window.setTimeout(() => copy.remove(), leavingMs)
  return copy
}
