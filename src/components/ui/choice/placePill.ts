const NOWHERE = { offsetLeft: 0, offsetTop: 0, offsetWidth: 0, offsetHeight: 0 }

export function placePill(bar: HTMLElement): void {
  const chosen = bar.querySelector<HTMLElement>('.on')
  const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = chosen ?? NOWHERE
  for (const [name, px] of Object.entries({ x, y, w, h })) bar.style.setProperty(`--${name}`, `${px}px`)
  // in a bar wider than the screen the chosen one stands in the middle
  if (chosen && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = x - (bar.clientWidth - w) / 2
}
