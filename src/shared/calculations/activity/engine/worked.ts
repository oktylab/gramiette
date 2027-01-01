import { SMOOTH, LINE_UNKNOWNS } from '@/shared/config/activity/smooth'
import type { EquationChange, Found, EquationStart } from '@/shared/calculations/activity/equations/Equations'
import { followed } from '@/shared/calculations/activity/equations/followed'
import type { Plane, XY } from '@/shared/calculations/activity/equations/Plane'
import { CompassSource } from '@/shared/calculations/activity/sources/CompassSource'
import type { LineMoment, LinePlaced, LineSource, LineUnknown } from '@/shared/calculations/activity/sources/lineSource'
import { NetworksSource } from '@/shared/calculations/activity/sources/NetworksSource'
import { PersonSource } from '@/shared/calculations/activity/sources/PersonSource'
import { satelliteDrift } from '@/shared/calculations/activity/sources/satelliteDrift'
import { SatellitesSource } from '@/shared/calculations/activity/sources/SatellitesSource'
import { StillnessSource } from '@/shared/calculations/activity/sources/StillnessSource'
import { StreetsSource } from '@/shared/calculations/activity/sources/StreetsSource'
import type { KnownReading } from '@/shared/calculations/activity/recording/readingsKnown'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { square } from '@/shared/utils/numbers'
import { headingsFelt } from './headingsFelt'
import { lineMoments, lostAfter } from './lineMoments'
import type { Place } from './places'
import { standing, stayed, together } from './standing'
import { streetPulls } from './streetPulls'
import type { Streets } from './Streets'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface LineGiven {
  plane: Plane
  streets: Streets | null
  fixes: Fixes
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Worked {
  line: XY[]
  isStanding: boolean[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function worked(places: Place[], { plane, streets, fixes }: LineGiven): Worked {
  const felt = places.map((place) => ({ ...place, at: plane.toMetres(place) }))
  const isStanding = standing(felt)
  const placed = felt.map((place, i): LinePlaced => ({ ...place, isStanding: !!isStanding[i], pull: null }))
  const headings = headingsFelt(fixes, places[0]?.t ?? 0)
  let line = lineOver(placed, headings)
  if (streets) {
    const walked = placed.map(({ t, off, isStanding: stands }) => ({
      t,
      drift: satelliteDrift(off),
      isStanding: stands,
    }))
    const pullsOver = streetPulls(walked, line, streets)
    for (const isAgain of [false, true]) {
      const pulls = pullsOver(line, isAgain)
      line = lineOver(
        placed.map((place, i) => ({ ...place, pull: pulls[i] ?? null })),
        headings,
      )
    }
  }
  const stays = stayed(line, isStanding, felt)
  return { line: together(line, stays), isStanding: stays }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lineOver(places: LinePlaced[], headings: KnownReading[]): XY[] {
  const moments = lineMoments(places, headings)
  const sources: LineSource[] = [
    new PersonSource(),
    new SatellitesSource(),
    new NetworksSource(),
    new StillnessSource(),
    new StreetsSource(),
    new CompassSource(),
  ]
  const found = followed<LineUnknown, LineMoment>(moments, LINE_UNKNOWNS, {
    starts: () => starts(places[0]),
    gone: ({ t }, last) => ({ seconds: t - last.t, metres: 0 }),
    moves,
    sources,
  })
  return found.flatMap((of, i): XY[] => (moments[i]?.place ? [[of('east'), of('north')]] : []))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function starts(first: LinePlaced | undefined): Partial<Record<LineUnknown, EquationStart>> {
  const { at = [0, 0], off = 0 } = first ?? {}
  const { startsWithin, startsAt } = SMOOTH
  const [within, pace] = [Math.max(startsWithin, off), { is: 0, off: startsAt }]
  return { east: { is: at[0], off: within }, north: { is: at[1], off: within }, eastward: pace, northward: pace }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function moves({ t }: LineMoment, last: LineMoment, now: Found<LineUnknown>): EquationChange<LineUnknown> {
  const { lostSpeed, turn, turnPerSpeed, startsAt } = SMOOTH
  const seconds = t - last.t
  const axes = [
    ['east', 'eastward'],
    ['north', 'northward'],
  ] as const
  if (seconds > lostAfter(last))
    return {
      becomes: axes.map(([, pace]) => [pace, pace, 0]),
      grows: axes.flatMap(([where, pace]) => [
        [where, where, square(lostSpeed * seconds)] as const,
        [pace, pace, square(startsAt)] as const,
      ]),
    }
  const corners = last.isRough ? 0 : turnPerSpeed * (square(now('eastward')) + square(now('northward')))
  const turns = square(turn + corners)
  return {
    becomes: axes.map(([where, pace]) => [where, pace, seconds]),
    grows: axes.flatMap(([where, pace]) => [
      [where, where, (turns * seconds ** 3) / 3] as const,
      [where, pace, (turns * seconds ** 2) / 2] as const,
      [pace, pace, turns * seconds] as const,
    ]),
  }
}
