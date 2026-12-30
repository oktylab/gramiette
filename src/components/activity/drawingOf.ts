import { EDGE, SIZE } from './SmallPicture.const'

const ROOM = SIZE - 2 * EDGE

// The way that was gone, as one line.
export function drawingOf(outline: [number, number][]): string {
  return `M${outline.map(([x, y]) => `${EDGE + x * ROOM} ${EDGE + y * ROOM}`).join('L')}`
}
