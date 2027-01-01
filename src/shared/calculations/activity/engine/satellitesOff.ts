import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { SATELLITES_OFF } from '@/shared/config/activity/smooth'
import { median } from '@/shared/utils/numbers'
import { bendAt } from './bend'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Bend {
  t: number
  beyond: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function satellitesOff(fixes: Fixes, isOfSatellites: boolean[]): (t: number) => number {
  const { every, around, middleToSpread } = SATELLITES_OFF
  const bends = bendsOf(fixes, isOfSatellites)
  const offs = new Map<number, number>()
  let [from, until] = [0, 0]
  return (t) => {
    const near = Math.round(t / every)
    const known = offs.get(near)
    if (known !== undefined) return known
    const at = near * every
    while ((bends[from]?.t ?? Infinity) < at - around) from++
    while ((bends[until]?.t ?? Infinity) <= at + around) until++
    const all = bends.slice(from, until).map(({ beyond }) => beyond)
    const off = all.length * every < around ? 0 : Math.max(0, median(all)) * middleToSpread
    offs.set(near, off)
    return off
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bendsOf(fixes: Fixes, isOfSatellites: boolean[]): Bend[] {
  return stretchesOf(fixes, isOfSatellites).flatMap((places) => {
    const t = places.map((i) => fixes.t[i] ?? 0)
    const gone = goneAlong(
      t,
      places.map((i) => fixes.speed[i] ?? 0),
    )
    return bentAt(t).flatMap(([before, here, after]): Bend[] => {
      const [from = 0, now = 0, to = 0] = [places[before], places[here], places[after]]
      if (fixes.speed[now] === null) return []
      const walked = ((gone[after] ?? 0) - (gone[before] ?? 0)) / 2
      return [{ t: t[here] ?? 0, beyond: bendAt(fixes, from, now, to) - walked }]
    })
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goneAlong(t: number[], speeds: number[]): number[] {
  let gone = 0
  return speeds.map((speed, k) => (gone += speed * ((t[k] ?? 0) - (t[k - 1] ?? t[k] ?? 0))))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bentAt(t: number[]): [number, number, number][] {
  const { every, over } = SATELLITES_OFF
  const [begin = 0, end = 0] = [t[0], t.at(-1)]
  const at: [number, number, number][] = []
  let [before, after] = [0, 0]
  let last = -Infinity
  for (const [here, now] of t.entries()) {
    if (now - last < every || now - over < begin || now + over > end) continue
    while ((t[before + 1] ?? now) <= now - over) before++
    while ((t[after] ?? now) < now + over) after++
    at.push([before, here, after])
    last = now
  }
  return at
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stretchesOf({ t, after }: Fixes, isOfSatellites: boolean[]): number[][] {
  const breaks = new Set(after)
  const stretches: number[][] = []
  let last = -Infinity
  for (const [i, now] of t.entries()) {
    if (breaks.has(i)) last = -Infinity
    if (!isOfSatellites[i]) continue
    if (now - last > SATELLITES_OFF.every) stretches.push([])
    stretches.at(-1)?.push(i)
    last = now
  }
  return stretches
}
