// The page that is shown.
export const SHOWN_PAGE = '.app-stack > .page[data-shown]'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A page as it looks now, without its slide.
export function copyOf(page: HTMLElement): HTMLElement {
  const copy = document.importNode(page, true)
  copy.className = 'page'
  copy.removeAttribute('style')
  return copy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A page that stays where it is and cannot be touched, scrolled to `y`.
export function layerOf(kind: string, path: string, { node, y }: { node: HTMLElement; y: number }): HTMLElement {
  const layer = document.createElement('div')
  layer.className = `page-layer ${kind}`
  layer.setAttribute('aria-hidden', 'true')
  layer.setAttribute('inert', '')
  layer.dataset.path = path
  const inside = node.querySelector<HTMLElement>(':scope > .page-in')
  if (inside && y) inside.style.transform = `translateY(${-y}px)`
  layer.appendChild(node)
  return layer
}
