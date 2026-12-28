// px a second: let go faster than this, and it turns
const FLICK = 400
// Closer than this and the finger has not chosen a direction.
export const SLOP_PX = 8
// As a share of the width: pulled further than this, and it turns.
const PULLED = 0.3

// What letting go does at `x` on something `width` wide: 1 the next one, -1 the one before, 0 stay.
export function turnOf(x: number, width: number, speed: number, canNext = true): -1 | 0 | 1 {
  const to = x < 0 ? 1 : -1
  if (Math.abs(x) < SLOP_PX || (to === 1 && !canNext)) return 0
  const along = to === 1 ? -speed : speed
  if (along < -FLICK) return 0
  return along > FLICK || Math.abs(x) > width * PULLED ? to : 0
}
