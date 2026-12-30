import { TRACK } from '@/config/activity'
import type { Correction, Fixes, Track } from '@/domain/activity'
import { median, tenths } from '@/domain/numbers'
import { metresBetween, type Place } from './distance'
import { NOT_SAID, type Said, saidOf } from './saidOf'
import { isBridged, isDrawnAt, isMoved } from './sure'
import { timed } from './timed'

interface Fix extends Place {
  /** its number among the places of the phone */
  i: number
  t: number
  h: number | null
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
}

// At sea level, in hPa. The height it gives is off by what the weather does, which `airHeights` takes out.
const SEA_LEVEL = 1013.25

const MS_PER_KMH = 1 / 3.6
// about a millimetre
const DEGREES = 1e7

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line somebody went, out of what the phone says each second: places that cannot be are left out, the wandering of the
// others is evened out, and only steps that are longer than what is left of it count. What the person said goes before that.
export function readPlaces(fixes: Fixes, fastestKmh: number, corrections: Correction[] = []): Reading {
  const { heights, isAir } = heightsOf(fixes)
  const said = saidOf(fixes, corrections)
  const sure = believed(fixes, heights, said)
  const fastest = fixes.line ? Infinity : fastestKmh * MS_PER_KMH
  const { pieces, jumps } = piecesOf(sure, fastest)
  // a line that was read before is not read again
  const steps = pieces.flatMap((piece) => (fixes.line ? timed(piece) : stepsOf(evened(timed(piece)))))
  const moved = steps.flatMap(({ i, isAfterBreak }, step) =>
    !isAfterBreak && isMoved(said, steps[step - 1]?.i ?? i, i) ? [step] : [],
  )
  return {
    track: {
      v: 1,
      t: steps.map(({ t }) => tenths(t)),
      lat: steps.map(({ lat }) => Math.round(lat * DEGREES) / DEGREES),
      lon: steps.map(({ lon }) => Math.round(lon * DEGREES) / DEGREES),
      h: steps.map(({ h }) => (h === null ? null : tenths(h))),
      after: steps.flatMap((step, i) => (step.isAfterBreak && i > 0 ? [i] : [])),
      air: isAir,
      ...(moved.length > 0 && { moved }),
    },
    at: steps.map(({ i }) => i),
    jumps,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The places that are read at all, each where the person or else the phone says it is.
function believed(fixes: Fixes, heights: (number | null)[], said: Said): Fix[] {
  const breaks = new Set(fixes.after)
  const isSure = surePlaces(fixes)
  let isAfterBreak = false
  return said.is.flatMap((what, i) => {
    isAfterBreak ||= what === 'break' || (breaks.has(i) && !isBridged(said, i))
    if (!said.stands.has(i) && (what === NOT_SAID ? !isSure[i] : what !== 'gone')) return []
    const fix = { ...fixAt(fixes, said, i), h: heights[i] ?? null, isAfterBreak }
    isAfterBreak = false
    return [fix]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fixAt({ t, lat, lon, acc, speed, room }: Fixes, said: Said, i: number): Omit<Fix, 'h' | 'isAfterBreak'> {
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
// Which places are believed at all. At a start the first ones are often far off, and each is better than the one before: they
// are left out until they are nearly as good as they get. What a line was read from is not known any more, and all of it counts.
export function surePlaces({ t, acc, after, line, room = 0 }: Fixes): boolean[] {
  const last = t.length - room
  const isSure = acc.map((metres, i) => i >= room && i < last && (!!line || metres <= TRACK.worstAccuracy))
  if (line) return isSure
  for (const start of [room, ...after]) {
    const until = (t[start] ?? 0) + TRACK.settles
    const end = t.findIndex((at, i) => i > start && at > until)
    const first = acc.slice(start, end < 0 ? last : Math.min(end, last))
    const good = Math.max(TRACK.leastStep, Math.min(...first) * TRACK.settledWithin)
    for (const [i, metres] of first.entries()) {
      if (metres <= good) break
      isSure[start + i] = false
    }
  }
  return isSure
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From the air where the phone measures it all along: it feels a metre, and satellites are off by many. How high the whole
// line lies is still taken from them.
function heightsOf({ h, air, line }: Fixes): { heights: (number | null)[]; isAir: boolean } {
  if (line) return { heights: h, isAir: line === 'air' }
  const isAir = air.length > 0 && air.every((pressure) => pressure !== null)
  if (!isAir) return { heights: h, isAir }
  const byAir = air.map((pressure) => 44_330 * (1 - (pressure / SEA_LEVEL) ** 0.190295))
  const apart = h.flatMap((height, i) => (height === null ? [] : [height - (byAir[i] ?? 0)]))
  const lift = apart.length ? median(apart) : 0
  return { heights: byAir.map((height) => height + lift), isAir }
}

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
// Each place as the mean of the ones around it, over the same few metres of the way for a walker and for a rider.
function evened(piece: Fix[]): Fix[] {
  return piece.map((fix, i) => {
    if (fix.isFixed) return fix
    const before = piece[Math.max(0, i - 10)] ?? fix
    const later = piece[Math.min(piece.length - 1, i + 10)] ?? fix
    const speed = metresBetween(before, later) / Math.max(1, later.t - before.t)
    const seconds = Math.min(6, TRACK.evenOver / Math.max(speed, 0.1))
    return meanAround(piece, i, seconds)
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function meanAround(piece: Fix[], i: number, seconds: number): Fix {
  const middle = piece[i]
  if (!middle) throw new Error('a place outside of the line')
  let weights = 0
  let lat = 0
  let lon = 0
  let speed = 0
  const add = (fix: Fix | undefined): boolean => {
    if (!fix || fix.isFixed || Math.abs(fix.t - middle.t) > 3 * seconds) return false
    const weight = Math.exp(-((fix.t - middle.t) ** 2) / (2 * seconds * seconds))
    weights += weight
    lat += weight * fix.lat
    lon += weight * fix.lon
    speed += weight * (fix.speed ?? 0)
    return true
  }
  add(middle)
  for (let back = i - 1; add(piece[back]); back--);
  for (let on = i + 1; add(piece[on]); on++);
  return {
    ...middle,
    lat: lat / weights,
    lon: lon / weights,
    speed: middle.speed === null ? null : speed / weights,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only what cannot be wandering is a step. The last place ends the line, also when it is less than a whole step away.
function stepsOf(piece: Fix[]): Fix[] {
  const steps: Fix[] = []
  for (const fix of piece) {
    const last = steps.at(-1)
    const isEnd = fix === piece.at(-1) && !isStill(fix)
    const least = last ? leastStep(last, fix) * (isEnd ? 0.5 : 1) : 0
    if (!last || fix.isFixed || fix.isEdge || metresBetween(last, fix) >= least) steps.push(fix)
  }
  return steps
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function leastStep(from: Fix, to: Fix): number {
  if (to.isSaid) return TRACK.leastStep
  const doubt = Math.max(from.acc, to.acc)
  return Math.max(TRACK.leastStep, doubt * (isStill(to) ? TRACK.stillReach : TRACK.stepPerDoubt))
}

const isStill = ({ speed, isSaid }: Fix): boolean => !isSaid && speed !== null && speed < TRACK.stillBelow
