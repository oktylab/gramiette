import { reducedMotion } from '@/page/app/look/LessMotion'

// Movement that goes on where a finger let go: a damped spring that starts with the finger's speed. The path is worked
// out beforehand and handed to the browser as keyframes, so it runs beside the page's own work.
export const SPRINGS = { fast: 1400, normal: 700, slow: 300 } as const
// the same for all three, so nothing swings back visibly
const DAMPING = 0.9
const FRAME_MS = 1000 / 60
const LONGEST_FRAMES = 120
// settled: closer than this, in px, and slower than this, in px a second
const NEAR = 0.5
const STILL = 20

export interface Moving {
  /** ends it here and says where that is */
  stop: () => number
  /** px a second, now */
  speed: () => number
}

interface Part {
  el: HTMLElement
  draw: (at: number) => Keyframe
}

interface Way {
  from: number
  to: number
  /** px a second at the start */
  speed: number
  kind?: keyof typeof SPRINGS
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function springPath(from: number, to: number, speed: number, stiffness: number): number[] {
  const free = Math.sqrt(stiffness)
  const damped = DAMPING * free
  const swing = free * Math.sqrt(1 - DAMPING * DAMPING)
  const away = from - to
  const push = (damped * away + speed) / swing
  const path = [from]
  for (let frame = 1; frame < LONGEST_FRAMES; frame++) {
    const seconds = (frame * FRAME_MS) / 1000
    const left = Math.exp(-damped * seconds)
    const cos = Math.cos(swing * seconds)
    const sin = Math.sin(swing * seconds)
    const at = left * (away * cos + push * sin)
    const now = left * ((push * swing - damped * away) * cos - (away * swing + damped * push) * sin)
    if (Math.abs(at) < NEAR && Math.abs(now) < STILL) break
    path.push(to + at)
  }
  path.push(to)
  return path
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function spring(parts: Part[], { from, to, speed, kind = 'normal' }: Way, arrived?: () => void): Moving {
  const path = reducedMotion() ? [to, to] : springPath(from, to, speed, SPRINGS[kind])
  const last = path.length - 1
  const pointAt = (frame: number): number => path.at(frame) ?? to
  // the end is the element's own style, the animation only plays on top of it
  for (const { el, draw } of parts) Object.assign(el.style, draw(to))
  const running = parts.map(({ el, draw }) => ({
    el,
    draw,
    animation: el.animate(path.map(draw), { duration: last * FRAME_MS, easing: 'linear' }),
  }))
  const lead = running.at(0)?.animation
  const frame = (): number => Math.min(last, Number(lead?.currentTime ?? 0) / FRAME_MS)
  let isOver = false
  lead?.addEventListener('finish', () => {
    if (isOver) return
    isOver = true
    arrived?.()
  })
  return {
    speed() {
      const before = Math.min(last - 1, Math.floor(frame()))
      return isOver ? 0 : ((pointAt(before + 1) - pointAt(before)) / FRAME_MS) * 1000
    },
    stop() {
      if (isOver) return to
      isOver = true
      const exact = frame()
      const before = Math.floor(exact)
      const here = pointAt(before) + (pointAt(before + 1) - pointAt(before)) * (exact - before)
      for (const { el, draw, animation } of running) {
        Object.assign(el.style, draw(here))
        animation.cancel()
      }
      return here
    },
  }
}
