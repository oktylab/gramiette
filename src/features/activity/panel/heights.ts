// How high the panel comes up on a phone of 844 px. Down, it says itself how much it needs.
const HEIGHTS = { ready: 640, going: 0, saved: 600 } as const
export type PanelSize = keyof typeof HEIGHTS

// The picture never goes away.
const LEAST_PICTURE = 200
// The corners of the panel lie over the picture.
export const OVERLAP = 30

export function heightsIn(screen: number, size: PanelSize, needed = 0): { low: number; high: number } {
  const most = Math.max(0, screen - LEAST_PICTURE)
  const low = Math.min(needed, most)
  return { low, high: Math.max(low, Math.min(HEIGHTS[size], most)) }
}
