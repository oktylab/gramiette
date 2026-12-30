export const TURN_SLOP_PX = 8

const TURN_FLICK = 400

const PULLED = 0.3

export function turnOf(x: number, width: number, speed: number, canNext = true): -1 | 0 | 1 {
  const to = x < 0 ? 1 : -1
  if (Math.abs(x) < TURN_SLOP_PX || (to === 1 && !canNext)) return 0
  const along = to === 1 ? -speed : speed
  if (along < -TURN_FLICK) return 0
  return along > TURN_FLICK || Math.abs(x) > width * PULLED ? to : 0
}
