import type { Corner } from './houses'

// The ground that houses of a tile stand on.
export interface Site {
  /** metres that the tile is wide */
  across: number
  /** metres above the sea, already raised as the hills are */
  groundAt: (corner: Corner) => number
}
