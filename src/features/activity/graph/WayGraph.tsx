import { type ReactElement, useMemo } from 'react'
import { useWay } from '@/components/activity/useWay'
import { Segmented } from '@/components/ui'
import type { Activity } from '@/contracts/activities'
import { levelsOf } from '@/features/activity/line/levelsOf'
import { useClock } from '@/features/activity/way/useClock'
import type { SavedWay } from '@/features/activity/way/useSavedWay'
import { useApp } from '@/page/app/useApp'
import { LINE_SHOWS, type LineShows, mapChoices } from '@/page/atlas/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import type { Profile } from '@/rules/activity/line/profile'
import { Graph } from './Graph'
import { type GraphLine, heightAlong, speedAlong } from './graphLine'
import { barsOver } from './wayBars'

const MOST_BARS = 44

interface WayGraphProps extends GraphedWay {
  at: number | null
  onAt: (at: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WayGraph({ at, onAt, ...gone }: WayGraphProps): ReactElement {
  const { t } = useApp()
  const chosen = useStoredValue(mapChoices).line
  const offered = LINE_SHOWS.filter((line) => line !== 'height' || gone.profile.heights)
  const shows = offered.includes(chosen) ? chosen : 'plain'
  const line = useGraph(gone, shows)
  return (
    <section className="act-hill">
      <Segmented
        label={t('act.line')}
        value={shows}
        options={offered.map((value) => ({ value, label: t(`act.line.${value}`) }))}
        onChange={(next) => mapChoices.change({ line: next })}
      />
      <Graph line={line} at={at} onAt={onAt} label={t(`act.line.${shows}`)} />
    </section>
  )
}

interface GraphedWay {
  item: Pick<Activity, 'distanceM' | 'seconds'>
  way: SavedWay
  profile: Profile
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useGraph({ item, way, profile }: GraphedWay, shows: LineShows): GraphLine {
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
    bars: barsOver({ track, along, parts }, xs[0] ?? 0, xs.at(-1) ?? 0, MOST_BARS),
    say: (i) => {
      const { value, unit } = units.far(along[i] ?? 0)
      return `${said(at[i])}, ${value} ${unit}`
    },
    sayAll: clock(at[0] ?? 0, at.at(-1)),
  }
}
