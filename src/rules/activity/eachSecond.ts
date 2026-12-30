import type { Fixes, Track } from '@/domain/activity'
import { fixesOfLine } from './fixesOfLine'

// Of a line that was kept without the places of the phone: a place for each second, evenly between those it has, and none over
// a break.
export function eachSecond(track: Track): Fixes {
  const { t, lat, lon, h, after } = track
  const breaks = new Set(after)
  const dense: Track = { ...track, t: [], lat: [], lon: [], h: [], after: [] }
  for (const [i, to] of t.entries()) {
    const from = i && !breaks.has(i) ? (t[i - 1] ?? to) : to
    if (breaks.has(i)) dense.after.push(dense.t.length)
    const steps = Math.max(1, Math.round(to - from))
    const between = (list: number[], k: number): number => {
      const [before = 0, now = 0] = [list[i - 1], list[i]]
      return k === steps ? now : before + ((now - before) * k) / steps
    }
    for (let k = 1; k <= steps; k++) {
      dense.t.push(between(t, k))
      dense.lat.push(between(lat, k))
      dense.lon.push(between(lon, k))
      dense.h.push(h[i] ?? null)
    }
  }
  return fixesOfLine(dense)
}
