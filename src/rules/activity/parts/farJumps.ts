import { TRACK } from '@/config/activity'
import type { Fixes, Track } from '@/domain/activity'
import { metresBetween } from '@/rules/activity/line/line'
import type { Way } from '@/rules/activity/way/wayOf'

export function farJumps(fixes: Fixes, track: Track, { at, jumps }: Pick<Way, 'at' | 'jumps'>): number[] {
  let step = 0
  return jumps.filter((i) => {
    while ((at[step + 1] ?? Infinity) <= i) step++
    const line = { lat: track.lat[step] ?? 0, lon: track.lon[step] ?? 0 }
    return metresBetween(line, { lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 }) > TRACK.worstAccuracy
  })
}
