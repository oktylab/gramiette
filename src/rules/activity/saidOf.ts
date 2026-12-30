import type { Correction, Fixes, StretchIs } from '@/domain/activity'
import { median } from '@/domain/numbers'
import type { Place } from './distance'

export const NOT_SAID = 'recorded'

export interface Said {
  /** for each place of the phone, what the person said it was */
  is: (StretchIs | typeof NOT_SAID)[]
  /** where the person put a place, by its number */
  stands: Map<number, Place>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What is left of all corrections, each lying over the ones before it.
export function saidOf(fixes: Fixes, corrections: Correction[]): Said {
  const last = fixes.t.length - 1
  const by: (Correction | null)[] = fixes.t.map(() => null)
  for (const correction of corrections) by.fill(correction, correction.from, Math.min(last, correction.to) + 1)
  const stands = new Map<number, Place>()
  for (const correction of new Set(by)) {
    const put = correction?.is === 'straight' ? correction.put : undefined
    if (put && by[put.at] === correction) stands.set(put.at, { lat: put.lat, lon: put.lon })
    if (correction?.is === 'stop') stand(fixes, by, correction, stands)
  }
  return { is: by.map((correction) => correction?.is ?? NOT_SAID), stands }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A stop is one place, the middle of what the phone said meanwhile, from its first moment to its last.
function stand({ lat, lon }: Fixes, by: (Correction | null)[], stop: Correction, stands: Map<number, Place>): void {
  const numbers = by.flatMap((correction, i) => (correction === stop ? [i] : []))
  const [first, end] = [numbers[0], numbers.at(-1)]
  if (first === undefined || end === undefined) return
  const middle = { lat: median(numbers.map((i) => lat[i] ?? 0)), lon: median(numbers.map((i) => lon[i] ?? 0)) }
  stands.set(first, middle)
  stands.set(end, middle)
}
