import { STANDING } from '@/config/smooth'
import { apart, type XY } from './Plane'

interface Felt {
  t: number
  at: XY
  /** m/s; null where the phone does not say */
  speed: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// For each second, whether somebody stands. Every second says a little for one or the other, and the row that explains all of
// them best counts, in which it costs something to stop and to go on: so neither one slow step nor one wrong place decides.
export function standing(felt: Felt[]): boolean[] {
  const { change } = STANDING
  // the cost of the best row that ends in moving or in standing, and where it came from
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
// How much likelier it is that somebody stands than that they walk, as a logarithm. The phone may say 0 for whoever is slow, so
// it also counts whether the places go on.
function forStanding(felt: Felt[], i: number): number {
  const { feltSpread, feltMost, placesSpread, placesSpreadAlone, placesMost } = STANDING
  const speed = felt[i]?.speed ?? null
  const goes = goneAround(felt, i)
  if (speed === null) return likelier(goes, placesSpreadAlone, placesMost)
  return likelier(speed, feltSpread, feltMost) + likelier(goes, placesSpread, placesMost)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Faster than a walk says no more than a walk does.
function likelier(speed: number, spread: number, most: number): number {
  const { walks, walksSpread } = STANDING
  const still = -0.5 * (speed / spread) ** 2 - Math.log(spread)
  const walking = -0.5 * ((Math.min(speed, walks) - walks) / walksSpread) ** 2 - Math.log(walksSpread)
  return Math.max(-most, Math.min(most, still - walking))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Metres a second over the seconds before or after, whichever is less: at both ends of a stop one of them is a walk.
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
// Of three places in a row, because each of them shakes.
function middleOf(felt: Felt[], i: number, towards: number): { t: number; at: XY } {
  const all = [i - 1, i, i + 1].flatMap((k) => felt[k + towards] ?? [])
  const mean = (read: (one: Felt) => number): number => all.reduce((sum, one) => sum + read(one), 0) / all.length
  return { t: mean(({ t }) => t), at: [mean(({ at }) => at[0]), mean(({ at }) => at[1])] }
}
