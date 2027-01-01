import type { Correction, Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { FASTEST_KMH, TRACK } from '@/shared/config/activity/activity'
import { KMH } from '@/shared/config/system/units'
import type { WayKind } from '@/shared/enums/activity'
import { Plane } from '@/shared/calculations/activity/equations/Plane'
import { pressuresFelt } from '@/shared/calculations/activity/height/pressuresFelt'
import { heightsAlong } from '@/shared/calculations/activity/height/heightsAlong'
import { fastestOnFoot, kindOfTrack } from '@/shared/calculations/activity/line/kind'
import { type Said, saidOf } from '@/shared/calculations/activity/way/said'
import { isMoved } from '@/shared/calculations/activity/way/sure'
import { tenths } from '@/shared/utils/numbers'
import { drawn, type DrawnStep } from './drawn'
import { placeTrusts, type Trust } from './placeTrusts'
import type { HeldLine } from './HeldLine'
import { momentsOf, onClock } from './moments'
import { fastestIn, unbrokenPieces } from './pieces'
import { type Place, placesIn } from './places'
import { Streets } from './Streets'
import { timed } from './timed'
import { worked } from './worked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityWay {
  kind: WayKind | null
  track: Track | null
  at: number[]
  jumps: number[]
  isStanding: boolean
  trusts: Trust[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Drawn {
  track: Track
  at: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Path {
  steps: DrawnStep[]
  pieces: Place[][]
  jumps: number[]
  isStanding: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityEngine(
  fixes: Fixes,
  corrections: Correction[] = [],
  held: HeldLine | null = null,
): ActivityWay {
  const said = saidOf(fixes, corrections)
  const trusted = placeTrusts(fixes)
  const places = placesIn(fixes, said, trusted)
  const widest = pathOf(places, fixes, FASTEST_KMH.bike, held)
  const first = trackOf(widest, fixes, said)
  const onFoot = fastestOnFoot(first)
  const isRead = kindOfTrack(first) === 'bike' || isWalkable(widest, onFoot)
  const path = isRead ? widest : pathOf(places, fixes, onFoot, held)
  const track = isRead ? first : trackOf(path, fixes, said)
  held?.keep(places.at(-1)?.t ?? 0)
  const moments = onClock(track.t, fixes.t, momentsOf(fixes, corrections))
  const way = { at: path.steps.map(({ i }) => i), track: { ...track, t: moments } }
  const { at, track: whole } = isWaited(fixes, way.at[0], said) ? fromTheTap(way, fixes) : way
  return {
    kind: kindOfTrack(first) ?? kindOfTrack(track),
    jumps: path.jumps,
    isStanding: path.isStanding,
    trusts: trusted.trusts,
    at,
    track: whole.t.length < 2 ? null : whole,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isWalkable = ({ jumps, pieces }: Path, kmh: number): boolean =>
  !jumps.length && Math.max(0, ...pieces.map(fastestIn)) * KMH <= kmh

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pathOf(places: Place[], fixes: Fixes, fastestKmh: number, held: HeldLine | null): Path {
  const { line, lat, lon, streets: lines = [] } = fixes
  const { pieces, jumps } = unbrokenPieces(places, line ? Infinity : fastestKmh / KMH)
  if (line)
    return {
      steps: pieces.flatMap(timed).map((place) => ({ ...place, isGuessed: false })),
      pieces,
      jumps,
      isStanding: false,
    }
  held?.again()
  const plane = new Plane({ lat: lat[0] ?? 0, lon: lon[0] ?? 0 })
  const streets = lines.length ? (held?.streets(lines, plane) ?? new Streets(lines, plane)) : null
  const given = { plane, streets, fixes }
  const all = pieces.map(timed).map((piece) => {
    const found = held?.follow(piece, given) ?? worked(piece, given)
    return { steps: drawn(piece, found, plane), isStanding: !!found.isStanding.at(-1) }
  })
  return { steps: all.flatMap(({ steps }) => steps), pieces, jumps, isStanding: !!all.at(-1)?.isStanding }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function trackOf({ steps, pieces }: Path, fixes: Fixes, said: Said): Track {
  const moved = steps.flatMap(({ i, isAfterBreak, isGuessed }, step) => {
    if (isAfterBreak) return []
    return isGuessed || isMoved(said, steps[step - 1]?.i ?? i, i) ? [step] : []
  })
  return {
    v: 1,
    t: steps.map(({ t }) => tenths(t)),
    lat: steps.map(({ lat }) => Math.round(lat * 1e7) / 1e7),
    lon: steps.map(({ lon }) => Math.round(lon * 1e7) / 1e7),
    h: heightsAlong(steps, pieces.flat(), fixes, said),
    after: steps.flatMap(({ isAfterBreak }, i) => (isAfterBreak && i > 0 ? [i] : [])),
    air: fixes.line ? fixes.line === 'air' : pressuresFelt(fixes).length > 0,
    ...(moved.length > 0 && { moved }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isWaited(fixes: Fixes, first: number | undefined, said: Said): boolean {
  const { t, line, room = 0 } = fixes
  if (line || first === undefined || first < room || (t[room] ?? 0) < TRACK.heardWithin) return false
  return said.is.slice(room, first + 1).every((is) => is === 'recorded')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fromTheTap({ track, at }: Drawn, { t }: Fixes): Drawn {
  const first = <T>(all: T[]): T[] => [...all.slice(0, 1), ...all]
  const later = (steps: number[]): number[] => steps.map((step) => step + 1)
  const began = Math.max(0, tenths((track.t[0] ?? 0) - (t[at[0] ?? 0] ?? 0)))
  return {
    at: first(at),
    track: {
      ...track,
      t: [began, ...track.t],
      lat: first(track.lat),
      lon: first(track.lon),
      h: first(track.h),
      after: later(track.after),
      moved: [1, ...later(track.moved ?? [])],
    },
  }
}
