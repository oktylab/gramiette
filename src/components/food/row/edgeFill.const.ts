// Colours along each of the two edges that have space beside them: fewer are flat, more are stripes.
export const COLOURS = 8
// How much of the picture counts as its edge.
export const EDGE_SHARE = 0.06
// How far the picture fades into the colours beside it, in percent of the square.
export const SOFT = 9
// A space thinner than this, in percent of the square, is not worth a fade.
export const LEAST_GAP = 1
// red, green, blue and how much covers
const COVERS = 3
export const CHANNELS = [0, 1, 2, COVERS]
// the most a channel holds
export const ALL = 255
export const HALF = 0.5
// a colour counts twice, and once each of the two beside it
export const WEIGHTS = 4
