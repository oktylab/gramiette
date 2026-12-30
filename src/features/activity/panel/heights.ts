// How high the panel comes up on a phone of 844 px. Lower, it says itself how much it needs.
const HEIGHTS = { ready: 640, going: 0, saved: 600, editing: 0 } as const
export type PanelSize = keyof typeof HEIGHTS

// The picture never goes away.
const LEAST_PICTURE = 200
// Where that leaves nothing to pull, with large text on a small phone, the card comes up at least so much, and less is seen.
const LEAST_PULL = 90
// The corners of the panel lie over the picture.
export const OVERLAP = 30

// All of it, what counts, and so little that the map has the screen.
export type PanelStop = 'up' | 'half' | 'down'

interface Needs {
  /** px for what counts to stand over the foot */
  half: number
  /** px for what is left when somebody wants to see the map */
  down: number
}

export type PanelHeights = Record<PanelStop, number>

export function heightsIn(screen: number, size: PanelSize, needs: Needs): PanelHeights {
  const most = Math.max(0, screen - LEAST_PICTURE)
  const half = Math.min(needs.half, most)
  // a way is put right with what is in the panel
  const down = size === 'editing' ? half : Math.min(needs.down, half)
  if (!HEIGHTS[size]) return { up: half, half, down }
  return { up: Math.max(half + LEAST_PULL, Math.min(HEIGHTS[size], most)), half, down }
}
