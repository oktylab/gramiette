const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Escape closes and Tab stays inside, but only for the sheet on top: one opened from another closes alone, and the
// keyboard cannot wander into the page behind.
export function keepFocusIn(sheet: HTMLElement, close: () => void): () => void {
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
// Where Tab has to go when the browser would leave the sheet, or null when it goes right by itself.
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
