import type { Fixes } from '@/domain/activity'
import { metresBetween, type Place } from '@/rules/activity/distance'
import { heightOfAir } from './heightOfAir'
import type { HeightSaid } from './HeightSaid'

export interface OnLine extends Place {
  /** its number among the places of the phone */
  i: number
  isAfterBreak: boolean
}

interface Trust {
  /** the phone was sure enough of where it was */
  isRead: (i: number) => boolean
  /** the person said that they went somewhere else, where the map has another height */
  isElsewhere: (i: number) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was said of the height at every place of the phone along the line, also at those the line leaves out: the air is felt
// where no satellite is seen.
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

type Said = Pick<HeightSaid, 'acc' | 'air' | 'satellites' | 'map'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A line that was read before has one height for each place, and says whose it was.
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
