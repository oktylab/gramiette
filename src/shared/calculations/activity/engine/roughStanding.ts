import { ROUGH, SMOOTH, STANDING } from '@/shared/config/activity/smooth'
import type { XY } from '@/shared/calculations/activity/equations/Plane'
import { apart } from '@/shared/calculations/activity/equations/xy'
import { clamp, mean } from '@/shared/utils/numbers'
import type { Felt } from './standing'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Middle {
  t: number
  at: XY
  over: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function roughStanding(places: Felt[], i: number): number {
  const here = places[i]
  if (!here) return 0
  const { off } = here
  const over = clamp(
    ((4 * off * Math.sqrt(2 * SMOOTH.driftFor)) / STANDING.walks) ** (2 / 3),
    ROUGH.overLeast,
    ROUGH.overMost,
  )
  const [before, after] = [middleOf(places, i, -1, over), middleOf(places, i, 1, over)]
  const [seconds, since] = [after.t - before.t, i ? here.t - (places[i - 1]?.t ?? 0) : 1]
  const byPlaces = seconds > ROUGH.every ? goes(before, after, off) * Math.min(1, since / (SMOOTH.driftFor / 4)) : 0
  return byPlaces + (here.speed === null ? 0 : bySpeed(here.speed) * Math.min(ROUGH.every, since))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goes(before: Middle, after: Middle, off: number): number {
  const seconds = after.t - before.t
  const speed = apart(before.at, after.at) / seconds
  const share = ({ over }: Middle): number => Math.min(1, SMOOTH.driftFor / Math.max(1, over))
  const still = (off * Math.sqrt(share(before) + share(after))) / seconds
  return likelier(speed, still, 2)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const bySpeed = (speed: number): number => clamp(likelier(speed, ROUGH.felt, 1), -1, 1)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function likelier(speed: number, spread: number, sides: number): number {
  const walking = Math.hypot(spread, STANDING.walksSpread)
  const [still, walks] = [speed / spread, (Math.min(speed, STANDING.walks) - STANDING.walks) / walking]
  const says = (walks ** 2 - still ** 2) / 2 + sides * Math.log(walking / spread)
  return clamp(says, -ROUGH.sure, ROUGH.sure)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(places: Felt[], from: number, way: 1 | -1, over: number): Middle {
  const start = places[from]?.t ?? 0
  const all: Felt[] = []
  for (let i = from; ; i += way) {
    const place = places[i]
    if (!place || Math.abs(place.t - start) > over) break
    all.push(place)
  }
  return {
    t: mean(all.map(({ t }) => t)),
    at: [mean(all.map(({ at }) => at[0])), mean(all.map(({ at }) => at[1]))],
    over: Math.abs((all.at(-1)?.t ?? start) - start),
  }
}
