import type { ReactElement } from 'react'
import { RowText } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { resultText, titleOf } from './activityText'
import { SmallPicture } from './SmallPicture'
import { useWay } from './useWay'

interface ActivityFaceProps {
  item: Pick<ActivityLine, 'kind' | 'startedAt' | 'seconds' | 'distanceM' | 'outline' | 'fromApp'>
  about: string
}

export function ActivityFace({ item, about }: ActivityFaceProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  return (
    <>
      <SmallPicture item={item} />
      <RowText title={titleOf(item, t)} subtitle={about} />
      <b className="num">{resultText(item, way)}</b>
    </>
  )
}
