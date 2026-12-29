import type { Track } from '@/domain/activity'

// The places from one second to another, both included. The start of the activity moves along with the first.
export function cutTrack(track: Track, from: number, to: number): Track {
  const first = track.t.findIndex((t) => t >= from)
  const last = track.t.findLastIndex((t) => t <= to)
  if (first < 0 || last < first) return { ...track, t: [], lat: [], lon: [], h: [], after: [] }
  const part = <V>(list: V[]): V[] => list.slice(first, last + 1)
  const start = track.t[first] ?? 0
  return {
    ...track,
    t: part(track.t).map((t) => Math.round((t - start) * 10) / 10),
    lat: part(track.lat),
    lon: part(track.lon),
    h: part(track.h),
    after: track.after.flatMap((i) => (i > first && i <= last ? [i - first] : [])),
  }
}
