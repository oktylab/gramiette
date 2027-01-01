import { TRACK } from '@/shared/config/activity/activity'
import { ROUGH, STANDING } from '@/shared/config/activity/smooth'
import type { XY } from '@/shared/calculations/activity/equations/Plane'
import { apart } from '@/shared/calculations/activity/equations/xy'
import { clamp, mean } from '@/shared/utils/numbers'
import type { Place } from './places'
import { roughStanding } from './roughStanding'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Felt extends Pick<Place, 't' | 'speed' | 'off' | 'isRough' | 'isBeside'> {
  at: XY
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function standing(felt: Felt[]): boolean[] {
  const good = felt.filter(({ isRough }) => !isRough)
  const alone = apartBy(
    ROUGH.every,
    felt.filter(({ isBeside }) => !isBeside),
  )
  const says = new Map<Felt, number>()
  for (const [i, place] of good.entries()) says.set(place, sureStanding(good, i))
  for (const [i, place] of alone.entries()) if (place.isRough) says.set(place, roughStanding(alone, i))
  return decided(
    felt.map((place) => says.get(place) ?? 0),
    felt[0]?.isRough ? 0 : STANDING.change / 2,
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stayed(line: XY[], isStanding: boolean[], felt: Pick<Felt, 'off'>[]): boolean[] {
  const isNear = (at: XY, i: number, spot: XY): boolean =>
    apart(at, spot) < clamp(felt[i]?.off ?? 0, TRACK.leastStep, STANDING.leftMost)
  const stays = [...isStanding]
  let first = 0
  let spot: XY = line[0] ?? [0, 0]
  for (let from = 0; from < line.length; from++) {
    let to = from
    while (to + 1 < line.length && isStanding[to + 1] === isStanding[from]) to++
    const isThere = isStanding[from] || line.slice(from, to + 1).every((at, k) => isNear(at, from + k, spot))
    if (isThere) {
      stays.fill(true, from, to + 1)
      spot = middleOf(line.slice(first, to + 1))
    } else {
      first = to + 1
    }
    from = to
  }
  return stays
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function together(line: XY[], isStanding: boolean[]): XY[] {
  const made = [...line]
  for (let from = 0; from < line.length; from++) {
    if (!isStanding[from]) continue
    let to = from
    while (isStanding[to + 1]) to++
    made.fill(middleOf(line.slice(from, to + 1)), from, to + 1)
    from = to
  }
  return made
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const middleOf = (all: XY[]): XY => [mean(all.map(([east]) => east)), mean(all.map(([, north]) => north))]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function apartBy(seconds: number, felt: Felt[]): Felt[] {
  let last = -Infinity
  return felt.filter(({ t, isRough }) => {
    const isNext = !isRough || t - last >= seconds
    if (isNext) last = t
    return isNext
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function decided(all: number[], before: number): boolean[] {
  const { change } = STANDING
  let [moves, stands] = [0, before]
  const came = all.map((says) => {
    const stopped = moves + change < stands
    const wentOn = stands + change < moves
    const [moved, still] = [moves, stands]
    moves = (wentOn ? still + change : moved) + Math.max(0, says)
    stands = (stopped ? moved + change : still) + Math.max(0, -says)
    return { stopped, wentOn }
  })
  let stood = stands < moves
  const is: boolean[] = []
  for (const { stopped, wentOn } of came.toReversed()) {
    is.push(stood)
    if (stood ? stopped : wentOn) stood = !stood
  }
  return is.toReversed()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sureStanding(felt: Felt[], i: number): number {
  const { feltSpread, feltMost, placesSpread, placesSpreadAlone, placesMost } = STANDING
  const speed = felt[i]?.speed ?? null
  const goes = goneAround(felt, i)
  if (speed === null) return likelierSure(goes, placesSpreadAlone, placesMost)
  return likelierSure(speed, feltSpread, feltMost) + likelierSure(goes, placesSpread, placesMost)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function likelierSure(speed: number, spread: number, most: number): number {
  const { walks, walksSpread } = STANDING
  const still = -0.5 * (speed / spread) ** 2 - Math.log(spread)
  const walking = -0.5 * ((Math.min(speed, walks) - walks) / walksSpread) ** 2 - Math.log(walksSpread)
  return clamp(still - walking, -most, most)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goneAround(felt: Felt[], i: number): number {
  const speeds = ([-1, 1] as const).flatMap((way) => {
    const [here, there] = [middleAt(felt, i, 0), middleAt(felt, reached(felt, i, way), -way)]
    const seconds = Math.abs(there.t - here.t)
    return seconds >= STANDING.over / 2 ? [apart(here.at, there.at) / seconds] : []
  })
  return speeds.length ? Math.min(...speeds) : STANDING.walks
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function reached(felt: Felt[], from: number, way: 1 | -1): number {
  const start = felt[from]?.t ?? 0
  let i = from
  while (felt[i + way] && Math.abs((felt[i]?.t ?? 0) - start) < STANDING.over) i += way
  return i
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleAt(felt: Felt[], i: number, towards: number): { t: number; at: XY } {
  const all = [i - 1, i, i + 1].flatMap((k) => felt[k + towards] ?? [])
  const [east, north] = [all.map(({ at }) => at[0]), all.map(({ at }) => at[1])]
  return { t: mean(all.map(({ t }) => t)), at: [mean(east), mean(north)] }
}
