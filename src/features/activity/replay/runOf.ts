import type { Activity } from '@/contracts/activities'
import type { Track } from '@/domain/activity'
import { alongOf } from '@/features/activity/map/way/lines/alongOf'
import { eachSecond } from '@/rules/activity/eachSecond'
import { headingsOf } from '@/rules/activity/headingsOf'
import { type Part, partsOf } from '@/rules/activity/partsOf'
import { wayOf } from '@/rules/activity/wayOf'
import { LiveAgain } from './LiveAgain'
import { Playing } from './Playing'

export interface Run {
  playing: Playing
  /** what the app knew at any second of it */
  live: LiveAgain
  /** all of it, as the phone recorded it */
  track: Track
  parts: Part[]
  /** how far along all of it each place of the phone is */
  along: ReadonlyMap<number, number>
}

// What the phone recorded, ready to go again; what the person put right later was not there yet. Where it did not keep which way
// it pointed, the arrow shows the way they went. Null without a way.
export function runOf({ fixes, track: kept }: Pick<Activity, 'fixes' | 'track'>): Run | null {
  // a line that another app had read already has few places, and a hole between two of them is no lost signal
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
    // on the way other places of the phone are on the line than in the end
    along: new Map(recorded.t.map((_, i) => [i, (last = known.get(i) ?? last)])),
  }
}
