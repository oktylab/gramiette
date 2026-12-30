// Seconds between two moments at which the springs are worked out.
export const DT = 1 / 480
// The mark on its grid of 256: its middle, and the middle of the circle its lines stand on, which lies under it.
export const MIDDLE = { x: 128, y: 126 }
export const PIVOT = { x: 128, y: 300 }
// The canvas shows so many of those to every side.
export const AROUND = 256
// How many lines a picture can have.
export const MOST = 9
// The lines of the mark, counted from the needle.
export const SIDES = [-3, -2, -1, 0, 1, 2, 3] as const
