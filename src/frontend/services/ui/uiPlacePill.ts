////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiPlacePill(bar: HTMLElement): () => void {
  place(bar)
  void getComputedStyle(bar, '::before').width
  bar.dataset.placed = ''
  const watch = new ResizeObserver(() => place(bar))
  watch.observe(bar)
  for (const button of bar.children) watch.observe(button)
  return () => watch.disconnect()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function place(bar: HTMLElement): void {
  const chosen = bar.querySelector<HTMLElement>('[aria-checked="true"]')
  const { offsetLeft: x = 0, offsetTop: y = 0, offsetWidth: w = 0, offsetHeight: h = 0 } = chosen ?? {}
  for (const [name, px] of Object.entries({ x, y, w, h })) bar.style.setProperty(`--${name}`, `${px}px`)
  if (chosen && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = x - (bar.clientWidth - w) / 2
}
