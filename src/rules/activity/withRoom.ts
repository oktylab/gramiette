import { ADDED } from '@/config/activity'
import type { Correction, Fixes } from '@/domain/activity'
import { saidOf } from './saidOf'
import { surePlaces } from './trackOf'

// The places of the phone with room at both ends for a part it never recorded. Nobody was there until a correction says so:
// then they stood where the way began, or where it ended, and the nearest of them at that very moment. `corrections` name the
// places by the numbers with the room.
export function withRoom(fixes: Fixes, corrections: Correction[]): Fixes {
  const { places: room, seconds } = ADDED
  const last = fixes.t.length - 1
  if (last < 0) return fixes
  const isSure = surePlaces(fixes)
  const ends = [Math.max(0, isSure.indexOf(true)), isSure.includes(true) ? isSure.lastIndexOf(true) : last]
  const [begin = 0, end = 0] = [fixes.t[0], fixes.t[last]]
  const step = seconds / (room - 1)
  const nobody = Array.from({ length: room }, (_, i) => i)
  // the same on every place of the room at one end
  const around = <T>(all: T[]): T[] => {
    const [before, after] = ends.map((i) => all.slice(i, i + 1))
    return [...nobody.flatMap(() => before ?? []), ...all, ...nobody.flatMap(() => after ?? [])]
  }
  const unknown = nobody.map(() => null)
  const roomy = {
    ...fixes,
    t: [...nobody.map((i) => begin - (room - 1 - i) * step), ...fixes.t, ...nobody.map((i) => end + i * step)],
    lat: around(fixes.lat),
    lon: around(fixes.lon),
    acc: around(fixes.acc),
    h: [...unknown, ...fixes.h, ...unknown],
    air: [...unknown, ...fixes.air, ...unknown],
    speed: [...unknown, ...fixes.speed, ...unknown],
    ground: fixes.ground && [...unknown, ...fixes.ground, ...unknown],
    heading: fixes.heading && [...unknown, ...fixes.heading, ...unknown],
    after: fixes.after.map((i) => i + room),
    room,
  }
  // an end that somebody put elsewhere is where they went on from
  const { stands } = saidOf(roomy, corrections)
  for (const [k, i] of ends.entries()) {
    const put = stands.get(i + room)
    const from = k ? last + 1 + room : 0
    if (put) roomy.lat.fill(put.lat, from, from + room)
    if (put) roomy.lon.fill(put.lon, from, from + room)
  }
  return roomy
}

// Corrections name the places by the numbers of the phone, and here by those with the room, `by` places further on.
export const shifted = (corrections: Correction[], by: number): Correction[] =>
  corrections.map((correction) => ({
    ...correction,
    from: correction.from + by,
    to: correction.to + by,
    ...(correction.is === 'straight' && correction.put && { put: { ...correction.put, at: correction.put.at + by } }),
  }))
