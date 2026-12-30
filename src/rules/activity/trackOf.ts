import { TRACK } from '@/config/activity'
import { SMOOTH } from '@/config/smooth'
import type { Correction, Fixes, Track } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { metresBetween, type Place } from './distance'
import { heightsOf } from './height/heightsOf'
import { saidAlong } from './height/saidAlong'
import { NOT_SAID, type Said, saidOf } from './saidOf'
import type { HeldLine } from './smooth/HeldLine'
import { isBridged, isDrawnAt, isMoved } from './sure'
import { timed } from './timed'
import { groundOf, walked } from './walked'

interface Fix extends Place {
  /** its number among the places of the phone */
  i: number
  t: number
  /** metres it may be off */
  acc: number
  /** m/s */
  speed: number | null
  isAfterBreak: boolean
  /** the person said so, and nothing is judged */
  isSaid: boolean
  /** it stands exactly here: put there by hand, or one end of a stop that was said */
  isFixed: boolean
  /** the person drew the line through here, and nobody knows when they passed */
  isDrawn: boolean
  /** the first or the last place of what somebody said was gone: it is on the line, however short that was */
  isEdge: boolean
}

export interface Reading {
  track: Track
  /** for each place of the line, its number among those of the phone */
  at: number[]
  /** the numbers of the places that cannot be, because nobody is that fast */
  jumps: number[]
  /** m/s of the fastest step between two places that count */
  fastest: number
  /** somebody stands at its end */
  isStanding: boolean
}

const MS_PER_KMH = 1 / 3.6
// about a millimetre
const DEGREES = 1e7

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line somebody went, out of what the phone says each second: places that cannot be are left out, and the others give the
// line together, with the streets of the map where they are known. What the person said goes before that.
// `held` is what is drawn already while somebody goes.
export function readPlaces(
  fixes: Fixes,
  fastestKmh: number,
  corrections: Correction[] = [],
  held: HeldLine | null = null,
): Reading {
  const said = saidOf(fixes, corrections)
  const sure = believed(fixes, said)
  const fastest = fixes.line ? Infinity : fastestKmh * MS_PER_KMH
  const { pieces, jumps } = piecesOf(sure, fastest)
  held?.again()
  const ground = groundOf(fixes, held)
  // a line that was read before is not read again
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
      lat: steps.map(({ lat }) => Math.round(lat * DEGREES) / DEGREES),
      lon: steps.map(({ lon }) => Math.round(lon * DEGREES) / DEGREES),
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
// The places that are read at all, each where the person or else the phone says it is.
function believed(fixes: Fixes, said: Said): Fix[] {
  const breaks = new Set(fixes.after)
  const isSure = surePlaces(fixes)
  let isAfterBreak = false
  return said.is.flatMap((what, i) => {
    isAfterBreak ||= what === 'break' || (breaks.has(i) && !isBridged(said, i))
    if (!said.stands.has(i) && (what === NOT_SAID ? !isSure[i] : what !== 'gone')) return []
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
  // when a part that was added began is known as well as where
  const isAdded = !!room && (i === 0 || i === t.length - 1)
  const isSaid = is[i] !== NOT_SAID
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
// Which places are believed at all. At a start, and when the signal is back, the first ones are often far off, and each is
// better than the one before: they are left out until they are nearly as good as they get. What a line was read from is not known any more, and all of it counts.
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
// At each place of the line, by all that was said between them too. Where the person drew the line, the map had another place.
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

const tenthsOrNull = (value: number | null): number | null => (value === null ? null : tenths(value))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line between two breaks. One jump is left out. When the places stay there, the ones before were wrong, and a new
// piece begins. When they go on as fast, somebody was driven, and nothing of it counts.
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
