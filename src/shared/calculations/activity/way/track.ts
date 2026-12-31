import type { Correction, Fixes, Track } from '@/shared/schemas/activity/activityTrack'
import { KMH } from '@/shared/config/system/units'
import { TRACK } from '@/shared/config/activity/activity'
import { SMOOTH } from '@/shared/config/activity/smooth'
import { tenths } from '@/shared/utils/numbers'
import { saidAlong } from '@/shared/calculations/activity/height/heightSaid'
import { heightsOf } from '@/shared/calculations/activity/height/heights'
import { metresBetween, type LinePlace } from '@/shared/calculations/activity/line/line'
import type { HeldLine } from '@/shared/calculations/activity/smooth/HeldLine'
import { type Said, saidOf } from './said'
import { isBridged, isDrawnAt, isMoved } from './sure'
import { groundUnder, walked } from './walked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Timed extends LinePlace {
  t: number
  isDrawn: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Fix extends LinePlace {
  i: number
  t: number
  acc: number
  speed: number | null
  isAfterBreak: boolean
  isSaid: boolean
  isFixed: boolean
  isDrawn: boolean
  isEdge: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface TrackReading {
  track: Track
  at: number[]
  jumps: number[]
  fastest: number
  isStanding: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readPlaces(
  fixes: Fixes,
  fastestKmh: number,
  corrections: Correction[] = [],
  held: HeldLine | null = null,
): TrackReading {
  const said = saidOf(fixes, corrections)
  const sure = believed(fixes, said)
  const fastest = fixes.line ? Infinity : fastestKmh * (1 / KMH)
  const { pieces, jumps } = piecesOf(sure, fastest)
  held?.again()
  const ground = groundUnder(fixes, held)
  const read = pieces.map((piece) =>
    fixes.line ? { steps: timed(piece), isStanding: false } : walked(timed(piece), ground),
  )
  const steps = read.flatMap((piece) => piece.steps)
  const moved = steps.flatMap(({ i, isAfterBreak }, step) =>
    !isAfterBreak && isMoved(said, steps[step - 1]?.i ?? i, i) ? [step] : [],
  )
  return {
    track: {
      v: 1,
      t: steps.map(({ t }) => tenths(t)),
      lat: steps.map(({ lat }) => Math.round(lat * 1e7) / 1e7),
      lon: steps.map(({ lon }) => Math.round(lon * 1e7) / 1e7),
      h: heightsOn(steps, fixes, { pieces, said }),
      after: steps.flatMap((step, i) => (step.isAfterBreak && i > 0 ? [i] : [])),
      air: fixes.line ? fixes.line === 'air' : fixes.air.some((pressure) => pressure !== null),
      ...(moved.length > 0 && { moved }),
    },
    at: steps.map(({ i }) => i),
    jumps,
    fastest: Math.max(0, ...pieces.map(fastestIn)),
    isStanding: !!read.at(-1)?.isStanding,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function surePlaces({ t, acc, after, line, room = 0 }: Fixes): boolean[] {
  const last = t.length - room
  const isSure = acc.map((metres, i) => i >= room && i < last && (!!line || metres <= TRACK.worstAccuracy))
  if (line) return isSure
  const found = t.flatMap((at, i) => (i > room && at - (t[i - 1] ?? at) > SMOOTH.lostAfter ? [i] : []))
  for (const start of [room, ...after, ...found]) {
    const until = (t[start] ?? 0) + TRACK.settles
    const end = t.findIndex((at, i) => i > start && at > until)
    const first = acc.slice(start, end < 0 ? last : Math.min(end, last))
    const good = Math.max(TRACK.settled, Math.min(...first) * TRACK.settledWithin)
    for (const [i, metres] of first.entries()) {
      if (metres <= good) break
      isSure[start + i] = false
    }
  }
  return isSure
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function timed<Fix extends Timed>(piece: Fix[]): Fix[] {
  const along: number[] = []
  for (const [i, fix] of piece.entries()) along.push((along[i - 1] ?? 0) + metresBetween(piece[i - 1] ?? fix, fix))
  return piece.map((fix, i) => {
    if (!fix.isDrawn) return fix
    const first = piece.findLastIndex((one, k) => k < i && !one.isDrawn)
    const next = piece.findIndex((one, k) => k > i && !one.isDrawn)
    const [before, after] = [piece[first], piece[next]]
    const [from = 0, at = 0, to = 0] = [along[first], along[i], along[next]]
    if (!before || !after || to <= from) return fix
    return { ...fix, t: before.t + ((at - from) / (to - from)) * (after.t - before.t) }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function believed(fixes: Fixes, said: Said): Fix[] {
  const breaks = new Set(fixes.after)
  const isSure = surePlaces(fixes)
  let isAfterBreak = false
  return said.is.flatMap((what, i) => {
    isAfterBreak ||= what === 'break' || (breaks.has(i) && !isBridged(said, i))
    if (!said.stands.has(i) && (what === 'recorded' ? !isSure[i] : what !== 'gone')) return []
    const fix = { ...fixAt(fixes, said, i), isAfterBreak }
    isAfterBreak = false
    return [fix]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fixAt({ t, lat, lon, acc, speed, room }: Fixes, said: Said, i: number): Omit<Fix, 'isAfterBreak'> {
  const { is, stands } = said
  const put = stands.get(i)
  const isAdded = !!room && (i === 0 || i === t.length - 1)
  const isSaid = is[i] !== 'recorded'
  return {
    i,
    t: t[i] ?? 0,
    lat: put?.lat ?? lat[i] ?? 0,
    lon: put?.lon ?? lon[i] ?? 0,
    acc: acc[i] ?? 0,
    speed: speed[i] ?? null,
    isSaid,
    isFixed: !!put,
    isDrawn: isDrawnAt(said, i) && !isAdded,
    isEdge: is[i] === 'gone' && (is[i - 1] !== 'gone' || is[i + 1] !== 'gone'),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heightsOn(steps: Fix[], fixes: Fixes, { pieces, said }: { pieces: Fix[][]; said: Said }): (number | null)[] {
  const read = new Set(pieces.flatMap((piece) => piece.map(({ i }) => i)))
  const all = saidAlong(fixes, steps, {
    isRead: (i) => read.has(i),
    isElsewhere: (i) => said.is[i] === 'straight',
  })
  const heights = heightsOf(all)
  const by = new Map(all.map(({ i }, k) => [i, heights[k] ?? null]))
  return steps.map(({ i }) => tenthsOrNull(by.get(i) ?? null))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const tenthsOrNull = (value: number | null): number | null => (value === null ? null : tenths(value))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function piecesOf(fixes: Fix[], fastest: number): { pieces: Fix[][]; jumps: number[] } {
  const pieces: Fix[][] = []
  const jumps = new Set<number>()
  let doubted: Fix[] = []
  const isPossible = (from: Fix, to: Fix): boolean =>
    from.isSaid || to.isSaid || metresBetween(from, to) <= fastest * Math.max(1, to.t - from.t)
  for (const fix of fixes) {
    const piece = pieces.at(-1)
    const last = piece?.at(-1)
    if (!piece || !last || fix.isAfterBreak) {
      pieces.push([fix])
      doubted = []
    } else if (isPossible(last, fix)) {
      piece.push(fix)
      doubted = []
    } else {
      jumps.add(fix.i)
      doubted = [...doubted, fix].slice(-TRACK.believedAfter)
      const [first = fix] = doubted
      if (doubted.length < TRACK.believedAfter || !isPossible(first, fix)) continue
      for (const { i } of doubted) jumps.delete(i)
      pieces.push(doubted.map((one, i) => ({ ...one, isAfterBreak: i === 0 })))
      doubted = []
    }
  }
  return { pieces, jumps: [...jumps] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fastestIn(piece: Fix[]): number {
  return piece.reduce((most, fix, i) => {
    const before = piece[i - 1]
    if (!before || fix.isSaid || before.isSaid) return most
    return Math.max(most, metresBetween(before, fix) / Math.max(1, fix.t - before.t))
  }, 0)
}
