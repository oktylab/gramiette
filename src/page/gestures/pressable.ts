const TAPPED = 'button, a[href], [role="button"], [role="switch"], summary, [data-press]'
const FIELD = 'input, select, textarea, label'
// A row whose switch is its only control works as a whole.
const SWITCH_ROW = '.lrow, .edit-r'
const SLIDES = '.seg > *, #bar > .tab'
// Wider than this, and as wide as its list: a row.
const ROW_FROM_PX = 200
const ROW_SHARE = 0.9

const isOff = (el: Element): boolean => el.matches(':disabled, [aria-disabled="true"]')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The row around a switch, when a tap on it means the switch.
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
  // the food and its plus are two buttons in one row: a press on the food lights the row
  return el.matches('.frow-b') ? el.closest<HTMLElement>('.frow') : el
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How it is drawn. ink: a thin layer over a thing with a shape of its own. dim: words or a picture without one, where a
// layer would be a box around nothing. aim: one of several to choose from, which answers by itself.
export function lookOf(el: HTMLElement): 'ink' | 'dim' | 'aim' {
  if (el.matches(SLIDES)) return 'aim'
  const { backgroundColor, borderTopLeftRadius } = getComputedStyle(el)
  if (backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(borderTopLeftRadius) > 0) return 'ink'
  const isRow = el.offsetWidth > ROW_FROM_PX && el.offsetWidth >= (el.parentElement?.clientWidth ?? 0) * ROW_SHARE
  return isRow ? 'ink' : 'dim'
}
