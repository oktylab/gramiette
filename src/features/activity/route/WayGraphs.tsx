import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { useApp } from '@/page/app/useApp'
import type { Profile } from '@/rules/activity/profile'
import { alongRoute } from './alongRoute'
import { Graph } from './Graph'

interface WayGraphsProps {
  profile: Profile
  metres: number
  seconds: number
  /** the place that is read, on both at once */
  at: number | null
  onAt: (at: number) => void
}

// The hill somebody went over and how fast, one under the other: a slow part is often a steep one.
export function WayGraphs({ profile, metres, seconds, at, onAt }: WayGraphsProps): ReactElement | null {
  const { t } = useApp()
  const way = useWay()
  if (profile.along.length < 2) return null
  return (
    <>
      {alongRoute({ metres, seconds, t, way }, profile).map((line) => (
        <section key={line.key} className="act-hill">
          <h2>{line.name}</h2>
          <Graph line={line} at={at} onAt={onAt} label={line.name} />
        </section>
      ))}
    </>
  )
}
