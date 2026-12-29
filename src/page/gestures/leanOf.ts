// How far a page leans at most toward a neighbour that would come, in px, and how soon it gets there.
const MOST = 36
const SOON = 1.6

// For something else that was rolled `by` so many neighbours: the first one moves it most.
export const leanOf = (by: number): number => -Math.sign(by) * MOST * (1 - Math.exp(-SOON * Math.abs(by)))
