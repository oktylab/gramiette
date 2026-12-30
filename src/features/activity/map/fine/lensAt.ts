import { APART_FAR, APART_NEAR, APART_PX, MOST_SHRUNK, SHRINK_PX } from './shrinkAround.const'

interface Seen {
  /** how large, as a share of its own size */
  scale: number
  /** px it is moved, down when positive */
  push: number
}

// What a lens over one row does to something that stands `away` px below it, or above it when negative. Beside the row there
// is more room, and the further away, the smaller it all is and the closer together.
export function lensAt(away: number): Seen {
  const far = Math.abs(away)
  const seenAt = APART_FAR * far + APART_NEAR * APART_PX * (1 - Math.exp(-far / APART_PX))
  return {
    scale: 1 - MOST_SHRUNK * (1 - Math.exp(-far / SHRINK_PX)),
    push: Math.sign(away) * (seenAt - far),
  }
}
