import { useMemo } from 'react'
import { useWay } from '@/components/activity'
import type { Activity } from '@/contracts/activities'
import { levelsOf } from '@/features/activity/map/line/levelsOf'
import { barsOver } from './barsOver'
import { useClock } from '@/features/activity/parts/useClock'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { useApp } from '@/page/app/useApp'
import type { LineShows } from '@/page/map/choices'
import type { Profile } from '@/rules/activity/profile'
import { heightAlong, speedAlong } from './alongRoute'
import type { GraphLine } from './graphLine'
import { BARS } from './useGraph.const'

export interface GraphedWay {
  item: Pick<Activity, 'distanceM' | 'seconds'>
  way: SavedWay
  profile: Profile
}

// The graph that goes with what the line shows on the map.
export function useGraph({ item, way, profile }: GraphedWay, shows: LineShows): GraphLine {
  const { t } = useApp()
  const units = useWay()
  const clock = useClock(way)
  const { track, at, parts } = way
  const { along } = profile
  const levels = useMemo(() => (shows === 'plain' ? null : levelsOf(way, shows)), [way, shows])
  if (levels) {
    const gone = { metres: item.distanceM, seconds: item.seconds, profile, levels, t, way: units }
    return shows === 'speed' ? speedAlong(gone) : heightAlong(gone)
  }
  const { t: xs } = track
  const said = (id = 0): string => clock(id)
  return {
    xs,
    bars: barsOver({ track, along, parts }, xs[0] ?? 0, xs.at(-1) ?? 0, BARS),
    say: (i) => {
      const { value, unit } = units.far(along[i] ?? 0)
      return `${said(at[i])}, ${value} ${unit}`
    },
    sayAll: clock(at[0] ?? 0, at.at(-1)),
  }
}
