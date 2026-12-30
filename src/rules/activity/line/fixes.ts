import type { Fixes, Stretch, Track } from '@/domain/activity'
import { wayOf } from '@/rules/activity/way/wayOf'
import type { Place } from './line'
import { measureTrack } from './measureTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fixesOfLine({ t, lat, lon, h, after, air }: Track): Fixes {
  return {
    t,
    lat,
    lon,
    h,
    acc: t.map(() => 0),
    air: t.map(() => null),
    speed: t.map(() => null),
    after,
    line: air ? 'air' : 'satellites',
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fixesUntil(fixes: Fixes, second: number): Fixes {
  const { t, lat, lon, h, acc, air, speed, heading, ground, after } = fixes
  const next = t.findIndex((moment) => moment > second)
  if (next < 0) return fixes
  const count = Math.max(1, next)
  return {
    ...fixes,
    t: t.slice(0, count),
    lat: lat.slice(0, count),
    lon: lon.slice(0, count),
    h: h.slice(0, count),
    acc: acc.slice(0, count),
    air: air.slice(0, count),
    speed: speed.slice(0, count),
    heading: heading?.slice(0, count),
    ground: ground?.slice(0, count),
    after: after.filter((i) => i < count),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function rawOf({ lat, lon, line, room = 0 }: Fixes): Place[] {
  if (line) return []
  return lat.slice(room, lat.length - room).map((north, i) => ({ lat: north, lon: lon[room + i] ?? 0 }))
}

export const stretchesOfLine = (track: Track): Stretch[] =>
  measureTrack(wayOf(fixesOfLine(track)).track ?? track).stretches
