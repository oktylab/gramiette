import { STANDING } from '@/shared/config/activity/smooth'
import { clamp, mean } from '@/shared/utils/numbers'
import type { XY } from './Plane'
import { apart } from './xy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Felt {
  t: number
  at: XY
  speed: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function standing(felt: Felt[]): boolean[] {
  const { change } = STANDING
  let [moves, stands] = [0, change / 2]
  const came = felt.map((_, i) => {
    const says = forStanding(felt, i)
    const stopped = moves + change < stands
    const wentOn = stands + change < moves
    const [before, still] = [moves, stands]
    moves = (wentOn ? still + change : before) + Math.max(0, says)
    stands = (stopped ? before + change : still) + Math.max(0, -says)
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
function forStanding(felt: Felt[], i: number): number {
  const { feltSpread, feltMost, placesSpread, placesSpreadAlone, placesMost } = STANDING
  const speed = felt[i]?.speed ?? null
  const goes = goneAround(felt, i)
  if (speed === null) return likelier(goes, placesSpreadAlone, placesMost)
  return likelier(speed, feltSpread, feltMost) + likelier(goes, placesSpread, placesMost)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function likelier(speed: number, spread: number, most: number): number {
  const { walks, walksSpread } = STANDING
  const still = -0.5 * (speed / spread) ** 2 - Math.log(spread)
  const walking = -0.5 * ((Math.min(speed, walks) - walks) / walksSpread) ** 2 - Math.log(walksSpread)
  return clamp(still - walking, -most, most)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goneAround(felt: Felt[], i: number): number {
  const speeds = ([-1, 1] as const).flatMap((way) => {
    const [here, there] = [middleOf(felt, i, 0), middleOf(felt, reached(felt, i, way), -way)]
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
function middleOf(felt: Felt[], i: number, towards: number): { t: number; at: XY } {
  const all = [i - 1, i, i + 1].flatMap((k) => felt[k + towards] ?? [])
  const [east, north] = [all.map(({ at }) => at[0]), all.map(({ at }) => at[1])]
  return { t: mean(all.map(({ t }) => t)), at: [mean(east), mean(north)] }
}
