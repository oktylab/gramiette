// How high the panel comes up on a phone of 844 px. Down, it says itself how much it needs.
const HEIGHTS = { ready: 640, going: 0, saved: 600, editing: 0 } as const
export type PanelSize = keyof typeof HEIGHTS

// The picture never goes away.
const LEAST_PICTURE = 200
// Where that leaves nothing to pull, with large text on a small phone, the card comes up at least so much, and less is seen.
const LEAST_PULL = 90
// The corners of the panel lie over the picture.
export const OVERLAP = 30

export function heightsIn(screen: number, size: PanelSize, needed = 0): { low: number; high: number } {
  const most = Math.max(0, screen - LEAST_PICTURE)
  const low = Math.min(needed, most)
  if (!HEIGHTS[size]) return { low, high: low }
  return { low, high: Math.max(low + LEAST_PULL, Math.min(HEIGHTS[size], most)) }
}
