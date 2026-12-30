import { answers } from '@/page/api/cache/AnswerCache'

const FADE = { duration: 240, easing: 'ease-out' }

const QUIET_MS = 300

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fadeIn(elements: Iterable<Element>): void {
  for (const element of elements) element.animate([{ opacity: 0, offset: 0 }], FADE)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fadeOut(shape: HTMLElement): boolean {
  const host = shape.offsetParent
  const block = shape.querySelector('wait-block, .wait-pic')
  const copy = shape.cloneNode(true)
  if (!block || !(host instanceof HTMLElement) || !(copy instanceof HTMLElement)) return false
  const [at, from] = [shape.getBoundingClientRect(), host.getBoundingClientRect()]
  const [top, left] = [at.top - from.top + host.scrollTop - host.clientTop, at.left - from.left - host.clientLeft]
  copy.classList.add('ghost-goes')
  Object.assign(copy.style, { top: `${top}px`, left: `${left}px`, width: `${at.width}px`, height: `${at.height}px` })
  const times = moving(shape).map(({ currentTime }) => currentTime)
  host.append(copy)
  moving(copy).forEach((animation, i) => {
    animation.currentTime = times[i] ?? null
  })
  void copy.animate({ opacity: [1, 0] }, { ...FADE, fill: 'forwards' }).finished.finally(() => copy.remove())
  return true
}

const moving = (shape: HTMLElement): Animation[] =>
  shape.getAnimations({ subtree: true }).filter(({ timeline }) => timeline === document.timeline)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function onQuiet(work: () => void): () => void {
  let next: ReturnType<typeof setTimeout> | undefined
  function look(before: number): void {
    void answers.arrived().then(() => {
      const came = answers.came()
      if (next === undefined) return
      if (came === before) return work()
      next = setTimeout(() => look(came), QUIET_MS)
    })
  }
  next = setTimeout(() => look(-1), QUIET_MS)
  return () => {
    clearTimeout(next)
    next = undefined
  }
}
