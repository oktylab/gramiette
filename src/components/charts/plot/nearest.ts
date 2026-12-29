// The place nearest to `x` that has something to say; -1 when none has.
export function nearest(x: number, count: number, at: (i: number) => number, has: (i: number) => boolean): number {
  const known = Array.from({ length: count }, (_, i) => i).filter(has)
  const distance = (i: number): number => Math.abs(at(i) - x)
  return known.reduce((best, i) => (best < 0 || distance(i) < distance(best) ? i : best), -1)
}
