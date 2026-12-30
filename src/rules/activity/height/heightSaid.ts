import { HEIGHT } from '@/config/height'
import type { Fixes } from '@/domain/activity'
import { mean, median } from '@/domain/numbers'
import { metresBetween, type Place } from '@/rules/activity/line/line'

const SEA_LEVEL = 1013.25

export interface HeightSaid {
  i: number
  t: number
  along: number
  acc: number
  air: number | null
  satellites: number | null
  map: number | null
  isAfterBreak: boolean
}

export interface Rise extends Pick<HeightSaid, 'air' | 'satellites' | 'map'> {
  seconds: number
}

interface OnLine extends Place {
  i: number
  isAfterBreak: boolean
}

interface Trust {
  isRead: (i: number) => boolean
  isElsewhere: (i: number) => boolean
}

type Said = Pick<HeightSaid, 'acc' | 'air' | 'satellites' | 'map'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function grouped(said: HeightSaid[]): HeightSaid[] {
  const groups: HeightSaid[][] = []
  for (const one of said) {
    const group = groups.at(-1) ?? []
    const [first] = group
    const isNew =
      !first || one.isAfterBreak || one.along - first.along >= HEIGHT.metres || one.t - first.t >= HEIGHT.seconds
    if (isNew) groups.push([one])
    else group.push(one)
  }
  return groups.map((group) => ({
    i: group[0]?.i ?? 0,
    t: mean(group.map(({ t }) => t)),
    along: mean(group.map(({ along }) => along)),
    acc: mean(group.map(({ acc }) => acc)),
    air: middleOf(group.map(({ air }) => air)),
    satellites: middleOf(group.map(({ satellites }) => satellites)),
    map: middleOf(group.map(({ map }) => map)),
    isAfterBreak: !!group[0]?.isAfterBreak,
  }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(heights: (number | null)[]): number | null {
  const known = heights.filter((height) => height !== null)
  return known.length ? median(known) : null
}

const heightOfAir = (pressure: number): number => 44_330 * (1 - (pressure / SEA_LEVEL) ** 0.190295)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function risesOver(groups: HeightSaid[], metres: number): Rise[] {
  const rises: Rise[] = []
  let k = 0
  for (const from of groups) {
    while (k < groups.length && (groups[k]?.along ?? 0) - from.along < metres) k++
    const to = groups[k]
    if (!to) break
    rises.push({
      seconds: to.t - from.t,
      air: apart(from.air, to.air),
      satellites: apart(from.satellites, to.satellites),
      map: apart(from.map, to.map),
    })
  }
  return rises
}

const apart = (from: number | null, to: number | null): number | null =>
  from === null || to === null ? null : to - from

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function saidAlong(fixes: Fixes, line: OnLine[], trust: Trust): HeightSaid[] {
  const { t } = fixes
  const said: HeightSaid[] = []
  let along = 0
  for (const [k, to] of line.entries()) {
    const before = line[k - 1]
    const metres = before ? metresBetween(before, to) : 0
    const [start = 0, end = 0] = [t[before?.i ?? to.i], t[to.i]]
    for (let i = before && !to.isAfterBreak ? before.i + 1 : to.i; i <= to.i; i++) {
      const at = t[i] ?? end
      said.push({
        i,
        t: at,
        along: along + (end > start ? (metres * (at - start)) / (end - start) : metres),
        isAfterBreak: to.isAfterBreak && i === to.i,
        ...saidAt(fixes, i, trust),
      })
    }
    along += metres
  }
  return said
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function saidAt({ h, acc, air, ground, line }: Fixes, i: number, { isRead, isElsewhere }: Trust): Said {
  const [height = null, pressure = null] = [h[i], air[i]]
  const isByAir = line === 'air'
  const felt = pressure === null ? null : heightOfAir(pressure)
  return {
    acc: acc[i] ?? 0,
    air: isByAir ? height : felt,
    satellites: isRead(i) && !isByAir ? height : null,
    map: isRead(i) && !isElsewhere(i) ? (ground?.[i] ?? null) : null,
  }
}
