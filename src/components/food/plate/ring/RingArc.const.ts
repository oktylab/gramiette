// Of the drawing, whose box is 100 wide.
const RADIUS = 44
const RIM = 11
export const AROUND = 2 * Math.PI * RADIUS
// between the round ends of two pieces
export const GAP = 3
// what a piece takes beside its own length: its two round ends and the gap
export const ENDS = RIM + GAP
// however little of the day a macro is, its room is seen
export const LEAST = ENDS + 9
export const CIRCLE = { cx: 50, cy: 50, r: RADIUS, strokeWidth: RIM }
