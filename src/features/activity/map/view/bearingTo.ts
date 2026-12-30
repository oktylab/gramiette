// Degrees that the phone may sway without the map turning after it: drawing the map for each of them would only cost power.
const LEAST = 1.5
const TAKES_MS = 280
// Degrees in a millisecond. Faster than that, nobody sees any more where they are.
const FASTEST = 0.2

// How the map lies `ms` later, on its way to where the phone points: the short way round, and softly.
export function bearingTo(from: number, to: number, ms: number): number {
  const left = ((((to - from + 180) % 360) + 360) % 360) - 180
  if (Math.abs(left) < LEAST) return from
  const step = left * (1 - Math.exp(-ms / TAKES_MS))
  return from + Math.max(-FASTEST * ms, Math.min(FASTEST * ms, step))
}
