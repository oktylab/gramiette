import { FASTEST_KMH, TRACK } from '@/config/activity'
import type { Fixes, RouteKind, Track } from '@/domain/activity'
import { median, tenths } from '@/domain/numbers'
import { metresBetween, type Place } from './distance'

interface Fix extends Place {
  t: number
  h: number | null
  isAfterBreak: boolean
}

// At sea level, in hPa. The height it gives is off by what the weather does, which `airHeights` takes out.
const SEA_LEVEL = 1013.25

const MS_PER_KMH = 1 / 3.6
// about a millimetre
const DEGREES = 1e7

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line somebody went, out of what the phone says each second: places that cannot be are left out, the wandering of the
// others is evened out, and only steps that are longer than what is left of it count.
export function trackOf(fixes: Fixes, kind: RouteKind): Track {
  const { heights, isAir } = heightsOf(fixes)
  const breaks = new Set(fixes.after)
  let isAfterBreak = false
  const sure = fixes.t.flatMap((t, i) => {
    isAfterBreak ||= breaks.has(i)
    if ((fixes.acc[i] ?? Infinity) > TRACK.worstAccuracy) return []
    const fix = { t, lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0, h: heights[i] ?? null, isAfterBreak }
    isAfterBreak = false
    return [fix]
  })
  const steps = piecesOf(sure, FASTEST_KMH[kind] * MS_PER_KMH).flatMap((piece) => stepsOf(evened(piece)))
  return {
    v: 1,
    t: steps.map(({ t }) => tenths(t)),
    lat: steps.map(({ lat }) => Math.round(lat * DEGREES) / DEGREES),
    lon: steps.map(({ lon }) => Math.round(lon * DEGREES) / DEGREES),
    h: steps.map(({ h }) => (h === null ? null : tenths(h))),
    after: steps.flatMap((step, i) => (step.isAfterBreak && i > 0 ? [i] : [])),
    air: isAir,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From the air where the phone measures it all along: it feels a metre, and satellites are off by many. How high the whole
// line lies is still taken from them.
function heightsOf({ h, air }: Fixes): { heights: (number | null)[]; isAir: boolean } {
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
// piece begins.
function piecesOf(fixes: Fix[], fastest: number): Fix[][] {
  const pieces: Fix[][] = []
  let doubted: Fix[] = []
  for (const fix of fixes) {
    const piece = pieces.at(-1)
    const last = piece?.at(-1)
    if (!piece || !last || fix.isAfterBreak) {
      pieces.push([fix])
      doubted = []
    } else if (metresBetween(last, fix) <= fastest * Math.max(1, fix.t - last.t)) {
      piece.push(fix)
      doubted = []
    } else {
      doubted.push(fix)
      if (doubted.length < TRACK.believedAfter) continue
      pieces.push(doubted.map((one, i) => ({ ...one, isAfterBreak: i === 0 })))
      doubted = []
    }
  }
  return pieces
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Each place as the mean of the ones around it, over the same few metres of the way for a walker and for a rider.
function evened(piece: Fix[]): Fix[] {
  return piece.map((fix, i) => {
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
  const add = (fix: Fix | undefined): boolean => {
    if (!fix || Math.abs(fix.t - middle.t) > 3 * seconds) return false
    const weight = Math.exp(-((fix.t - middle.t) ** 2) / (2 * seconds * seconds))
    weights += weight
    lat += weight * fix.lat
    lon += weight * fix.lon
    return true
  }
  add(middle)
  for (let back = i - 1; add(piece[back]); back--);
  for (let on = i + 1; add(piece[on]); on++);
  return { ...middle, lat: lat / weights, lon: lon / weights }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The last place ends the line, also when it is less than a whole step away.
function stepsOf(piece: Fix[]): Fix[] {
  const steps: Fix[] = []
  for (const fix of piece) {
    const last = steps.at(-1)
    const least = fix === piece.at(-1) ? TRACK.leastStep / 2 : TRACK.leastStep
    if (!last || metresBetween(last, fix) >= least) steps.push(fix)
  }
  return steps
}
