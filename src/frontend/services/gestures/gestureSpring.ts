import { GESTURE_SPRING } from '@/frontend/config/gestures/gesture'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { gestureSpringPath } from '@/frontend/utils/gestures/gestureSpringPath'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface GestureMoving {
  stop: () => number
  speed: () => number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface GestureSpringPart {
  el: HTMLElement
  draw: (at: number) => Keyframe
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Way {
  from: number
  to: number
  speed: number
  kind?: keyof typeof GESTURE_SPRING.stiffness
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function gestureSpring(
  parts: GestureSpringPart[],
  { from, to, speed, kind = 'normal' }: Way,
  arrived?: () => void,
): GestureMoving {
  const frameMs = 1000 / 60
  const path = reducedMotion() ? [to, to] : gestureSpringPath(from, to, speed, GESTURE_SPRING.stiffness[kind])
  const last = path.length - 1
  const pointAt = (frame: number): number => path.at(frame) ?? to
  for (const { el, draw } of parts) Object.assign(el.style, draw(to))
  const running = parts.map(({ el, draw }) => ({
    el,
    draw,
    animation: el.animate(path.map(draw), { duration: last * frameMs, easing: 'linear' }),
  }))
  const lead = running.at(0)?.animation
  const frame = (): number => Math.min(last, Number(lead?.currentTime ?? 0) / frameMs)
  let isOver = false
  lead?.addEventListener('finish', () => {
    if (isOver) return
    isOver = true
    arrived?.()
  })
  return {
    speed() {
      const before = Math.min(last - 1, Math.floor(frame()))
      return isOver ? 0 : ((pointAt(before + 1) - pointAt(before)) / frameMs) * 1000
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
