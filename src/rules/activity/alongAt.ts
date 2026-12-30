// Metres gone at a moment between two places of a line. `t`: when each of them was reached.
export function alongAt(t: number[], along: number[], at: number): number {
  let [low, high] = [0, t.length - 1]
  if (at <= (t[low] ?? 0)) return 0
  if (at >= (t[high] ?? 0)) return along[high] ?? 0
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if ((t[middle] ?? 0) <= at) low = middle
    else high = middle
  }
  const [began = 0, ended = 0] = [t[low], t[high]]
  const [before = 0, after = 0] = [along[low], along[high]]
  return before + (ended > began ? (at - began) / (ended - began) : 0) * (after - before)
}
