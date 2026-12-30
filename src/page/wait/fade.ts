// The real thing comes while its shapes go.
const FADE = { duration: 240, easing: 'ease-out' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fadeIn(elements: Iterable<Element>): void {
  for (const element of elements) element.animate([{ opacity: 0, offset: 0 }], FADE)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// React takes the shape out as soon as the real thing is there, so a copy of its blocks fades. Answers whether there was
// anything to see: what came quickly had no blocks yet, and simply stands there.
export function fadeOut(shape: HTMLElement): boolean {
  const host = shape.offsetParent
  const block = shape.querySelector('wait-block, .wait-pic')
  const seen = block ? Number(getComputedStyle(block).opacity) : 0
  const copy = shape.cloneNode(true)
  if (seen === 0 || !(host instanceof HTMLElement) || !(copy instanceof HTMLElement)) return false
  const [at, from] = [shape.getBoundingClientRect(), host.getBoundingClientRect()]
  const [top, left] = [at.top - from.top + host.scrollTop - host.clientTop, at.left - from.left - host.clientLeft]
  copy.classList.add('ghost-goes')
  Object.assign(copy.style, { top: `${top}px`, left: `${left}px`, width: `${at.width}px`, height: `${at.height}px` })
  const times = moving(shape).map(({ currentTime }) => currentTime)
  host.append(copy)
  // the logo goes on from where it is
  moving(copy).forEach((animation, i) => {
    animation.currentTime = times[i] ?? null
  })
  void copy.animate({ opacity: [seen, 0] }, { ...FADE, fill: 'forwards' }).finished.finally(() => copy.remove())
  return true
}

// Those that run by the clock: one that follows a finger has no time that could be set.
const moving = (shape: HTMLElement): Animation[] =>
  shape.getAnimations({ subtree: true }).filter(({ timeline }) => timeline === document.timeline)
