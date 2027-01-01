import { type RawPlace, rawOf } from '@/shared/calculations/activity/line/fixes'
import { type LinePlace, placeOn } from '@/shared/calculations/activity/line/line'
import type { ActivityMotion } from './activityNow'
import type { ActivityShownWay, ActivityWhole } from './activityWhole'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type ActivityHeard = 'now' | 'before' | 'never'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityPath {
  way: ActivityShownWay | null
  raw: RawPlace[]
  heard: ActivityHeard
  end: { places: LinePlace[]; doubts: number[] } | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityPath(whole: ActivityWhole, heard: ActivityHeard): ActivityPath {
  const { fixes, shown, way } = whole
  const { trusts } = way
  const known = { way: shown, raw: rawOf(fixes), heard }
  if (heard !== 'now' || trusts.findLast((trust) => trust !== 'beside') === 'sure') return { ...known, end: null }
  const { track, at } = way
  const step = at.at(-1) ?? -1
  const last = shown?.parts.at(-1)
  if (shown && last?.is === 'unsure' && trusts[step] === 'rough') {
    const { places, doubts } = last
    return { ...known, way: { ...shown, parts: shown.parts.slice(0, -1) }, end: { places, doubts } }
  }
  const begin = fixes.after.at(-1) ?? 0
  const later = [...trusts.keys()].filter((i) => i > step && i >= begin && trusts[i] !== 'beside')
  const places = later.map((i) => placeOn(fixes, i))
  const doubts = later.map((i) => fixes.acc[i] ?? 0)
  if (!track || step < begin) return { ...known, end: { places, doubts } }
  return {
    ...known,
    end: { places: [placeOn(track, track.t.length - 1), ...places], doubts: [0, ...doubts] },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heardIn({ fixes }: ActivityWhole, motion: ActivityMotion, goesSince: number | null): ActivityHeard {
  if (goesSince === null || (fixes.t.at(-1) ?? -Infinity) < goesSince) return 'never'
  return motion === 'lost' ? 'before' : 'now'
}
