import type { Correction, Fixes, Told } from '@/shared/schemas/activity/activityTrack'
import { median } from '@/shared/utils/numbers'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Said {
  is: Told['is'][]
  stands: Map<number, LinePlace>
  isSure: boolean[]
  isTimed: boolean[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function endsOf({ t, room = 0 }: Pick<Fixes, 't' | 'room'>, { is }: Pick<Said, 'is'>): [number, number] {
  const isThere = (what: Said['is'][number], i: number): boolean =>
    (i >= room && i < t.length - room) || (what !== 'recorded' && what !== 'break')
  return [is.findIndex(isThere), is.findLastIndex(isThere)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function saidOf(fixes: Fixes, corrections: Correction[]): Said {
  const last = fixes.t.length - 1
  const by: (Told | null)[] = fixes.t.map(() => null)
  const isTimed = fixes.t.map(() => false)
  for (const correction of corrections) {
    const [from, end] = [correction.from, Math.min(last, correction.to) + 1]
    if (correction.is === 'took') isTimed.fill(!!correction.sure, from, end)
    else by.fill(correction, from, end)
  }
  const stands = new Map<number, LinePlace>()
  for (const correction of new Set(by)) {
    const put = correction?.is === 'straight' ? correction.put : undefined
    if (put && by[put.at] === correction) stands.set(put.at, { lat: put.lat, lon: put.lon })
    if (correction?.is === 'stop') stand(fixes, by, correction, stands)
  }
  return {
    is: by.map((correction) => correction?.is ?? 'recorded'),
    stands,
    isSure: by.map((correction) => !!correction?.sure),
    isTimed,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stand({ lat, lon }: Fixes, by: (Told | null)[], stop: Told, stands: Map<number, LinePlace>): void {
  const numbers = by.flatMap((correction, i) => (correction === stop ? [i] : []))
  const [first, end] = [numbers[0], numbers.at(-1)]
  if (first === undefined || end === undefined) return
  const middle = { lat: median(numbers.map((i) => lat[i] ?? 0)), lon: median(numbers.map((i) => lon[i] ?? 0)) }
  stands.set(first, middle)
  stands.set(end, middle)
}
