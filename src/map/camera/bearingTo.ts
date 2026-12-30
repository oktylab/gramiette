const LEAST = 1.5

const TAKES_MS = 280

const FASTEST = 0.2

export function bearingTo(from: number, to: number, ms: number): number {
  const left = ((((to - from + 180) % 360) + 360) % 360) - 180
  if (Math.abs(left) < LEAST) return from
  const step = left * (1 - Math.exp(-ms / TAKES_MS))
  return from + Math.max(-FASTEST * ms, Math.min(FASTEST * ms, step))
}
