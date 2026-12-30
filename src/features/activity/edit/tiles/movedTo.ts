import type { Stretch } from '@/features/activity/map/way/lines/wayLines'

// The borders once a tile has other ends: what it was pulled over is gone.
export function movedTo(borders: number[], before: Stretch, { from, to }: Stretch): number[] {
  const outside = borders.filter((id) => (id < before.from && id < from) || (id > before.to && id > to))
  return [...new Set([...outside, from, to])].sort((one, other) => one - other)
}
