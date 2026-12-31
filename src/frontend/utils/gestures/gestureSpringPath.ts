import { GESTURE_SPRING } from '@/frontend/config/gestures/gesture'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function gestureSpringPath(from: number, to: number, speed: number, stiffness: number): number[] {
  const { damping, mostFrames, nearPx, still } = GESTURE_SPRING
  const free = Math.sqrt(stiffness)
  const damped = damping * free
  const swing = free * Math.sqrt(1 - damping * damping)
  const away = from - to
  const push = (damped * away + speed) / swing
  const path = [from]
  for (let frame = 1; frame < mostFrames; frame++) {
    const seconds = (frame * (1000 / 60)) / 1000
    const left = Math.exp(-damped * seconds)
    const cos = Math.cos(swing * seconds)
    const sin = Math.sin(swing * seconds)
    const at = left * (away * cos + push * sin)
    const now = left * ((push * swing - damped * away) * cos - (away * swing + damped * push) * sin)
    if (Math.abs(at) < nearPx && Math.abs(now) < still) break
    path.push(to + at)
  }
  path.push(to)
  return path
}
