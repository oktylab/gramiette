import type { Fixes, Track } from '@/domain/activity'

// Of an activity from before the places of the phone were kept there is only the line. Read as places it gives itself again.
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
