import type { Activity } from '@/contracts/activities'
import type { Track } from '@/domain/activity'
import { neverChanges } from '@/page/app/neverChanges'
import { eachSecond } from '@/rules/activity/line/fixes'
import { headingsOf } from '@/rules/activity/line/headingsOf'
import { alongOf } from '@/rules/activity/line/line'
import type { Part } from '@/rules/activity/parts/Judge'
import { partsOf } from '@/rules/activity/parts/partsOf'
import { wayOf } from '@/rules/activity/way/wayOf'
import { LiveAgain } from './LiveAgain'
import { Playing } from './Playing'

export interface Run {
  playing: Playing
  live: LiveAgain
  track: Track
  parts: Part[]
  along: ReadonlyMap<number, number>
}

export function runOf({ fixes, track: kept }: Pick<Activity, 'fixes' | 'track'>): Run | null {
  const recorded = fixes && !fixes.line ? fixes : eachSecond(kept)
  const way = wayOf(recorded)
  const { track } = way
  if (!track) return null
  const parts = partsOf(recorded, { ...way, track })
  const known = alongOf(parts)
  const isPointed = recorded.heading?.some((degrees) => degrees !== null)
  let last = 0
  return {
    playing: new Playing(recorded.t[0] ?? 0, recorded.t.at(-1) ?? 0),
    live: new LiveAgain(isPointed ? recorded : { ...recorded, heading: headingsOf(recorded, track) }),
    track,
    parts,
    along: new Map(recorded.t.map((_, i) => [i, (last = known.get(i) ?? last)])),
  }
}

export const NOT_PLAYING = { subscribe: neverChanges, now: (): null => null }
