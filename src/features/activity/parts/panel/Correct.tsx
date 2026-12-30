import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import type { Activity } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'
import type { Profile } from '@/rules/activity/profile'
import type { Correcting } from '@/features/activity/parts/useCorrecting'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { PartList } from './PartList'
import { PartPanel } from './PartPanel'
import { PointPanel } from './PointPanel'

interface CorrectProps {
  item: Activity
  way: SavedWay
  profile: Profile
  correcting: Correcting
}

// Something is put right: all that happened, then one stretch of it, then one point of that. The whole of it stands below, so
// that each change is seen in it.
export function Correct({ item, way, profile, correcting }: CorrectProps): ReactElement {
  const { t } = useApp()
  const units = useWay()
  const { kind, startedAt, distanceM, seconds } = item
  const { part, chosen, choose } = correcting
  const { value, unit } = units.far(distanceM)
  const point = chosen?.point ?? null
  return (
    <div className="part-all" data-seen>
      {!chosen && <PartList {...{ way, profile, kind, startedAt }} onChoose={choose} />}
      {part && point === null && <PartPanel {...{ way, profile, kind, startedAt, part, correcting }} />}
      {point !== null && <PointPanel {...{ way, startedAt, correcting, point }} />}
      <p className="part-whole num" role="status">
        {t('act.part.whole')}
        <b>{`${value} ${unit}`}</b>
        <b>{clockText(seconds)}</b>
      </p>
    </div>
  )
}
