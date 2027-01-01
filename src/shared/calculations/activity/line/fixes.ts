import type { AlongMap, Fixes, Heard, HeardEvents, Track } from '@/shared/schemas/activity/activityTrack'
import type { LinePlace } from './line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface RawPlace extends LinePlace {
  provider: string
}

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
export const noFixes = (): Fixes => ({ t: [], lat: [], lon: [], h: [], acc: [], air: [], speed: [], after: [] })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withSameAlong(fixes: Fixes, { lat, lon, ground, streets }: Fixes): Fixes {
  const other = lat.findIndex((north, i) => north !== fixes.lat[i] || lon[i] !== fixes.lon[i])
  return withAlong(fixes, { streets, ground: other < 0 ? ground : ground?.slice(0, other) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withAlong(fixes: Fixes, { ground, streets }: AlongMap): Fixes {
  return {
    ...fixes,
    ...(streets?.length && { streets }),
    ...(ground?.length && { ground: fixes.t.map((_, i) => ground[i] ?? null) }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fixesUntil(fixes: Fixes, second: number): Fixes {
  const { t, lat, lon, h, acc, air, speed, heading, ground, after, networks, heard } = fixes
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
    ...(heard && { heard: heardUntil(heard, { count, second }) }),
    ...(networks && { networks: networks.filter((i) => i < count) }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heardUntil(
  { places, compass, pressure, stepDetector, stepCounter, ...rest }: Heard,
  { count, second }: { count: number; second: number },
): Heard {
  const until = ({ t, events }: HeardEvents): HeardEvents => {
    const next = t.findIndex((moment) => moment > second)
    return next < 0 ? { t, events } : { t: t.slice(0, next), events: events.slice(0, next) }
  }
  return {
    ...rest,
    places: places.slice(0, count),
    compass: until(compass),
    pressure: until(pressure),
    stepDetector: until(stepDetector),
    stepCounter: until(stepCounter),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function rawOf({ lat, lon, line, networks, heard, room = 0 }: Fixes): RawPlace[] {
  if (line) return []
  const others = new Set(networks)
  return lat.slice(room, lat.length - room).map((north, i) => ({
    lat: north,
    lon: lon[i + room] ?? 0,
    provider: heard?.places[i]?.provider ?? (others.has(i + room) ? 'network' : 'gps'),
  }))
}
