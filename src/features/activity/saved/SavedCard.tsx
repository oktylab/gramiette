import type { ReactElement } from 'react'
import { useRemoveActivity } from '@/components/activity/useRemoveActivity'
import type { Activity } from '@/contracts/activities'
import { WayFacts } from '@/features/activity/card/WayFacts'
import { WayGraph } from '@/features/activity/graph/WayGraph'
import type { SavedWay } from '@/features/activity/way/useSavedWay'
import { goBack } from '@/page/gestures/pages/goBack'
import type { Profile } from '@/rules/activity/line/profile'
import { SavedChanges } from './SavedChanges'
import { SavedHead } from './SavedHead'

interface SavedCardProps {
  item: Activity
  way: SavedWay
  profile: Profile
  at: number | null
  onAt: (at: number | null) => void
  onReplay: () => void
  onEdit: () => void
}

export function SavedCard({ item, way, profile, at, onAt, onReplay, onEdit }: SavedCardProps): ReactElement {
  const removeOne = useRemoveActivity()
  async function remove(): Promise<void> {
    if (await removeOne(item)) goBack('/activity')
  }
  return (
    <>
      <SavedHead item={item} onReplay={onReplay} />
      <WayFacts gone={{ ...item, metres: item.distanceM }} />
      <WayGraph {...{ item, way, profile, at, onAt }} />
      <SavedChanges item={item} onEdit={onEdit} onRemove={() => void remove()} />
    </>
  )
}
