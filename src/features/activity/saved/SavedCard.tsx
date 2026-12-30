import type { ReactElement } from 'react'
import { useRemoveActivity } from '@/components/activity'
import type { Activity } from '@/contracts/activities'
import { WayFacts } from '@/features/activity/card/WayFacts'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { WayGraph } from '@/features/activity/route/WayGraph'
import { goBack } from '@/page/gestures/pages/goBack'
import type { Profile } from '@/rules/activity/profile'
import { SavedChanges } from './SavedChanges'
import { SavedHead } from './SavedHead'

interface SavedCardProps {
  item: Activity
  way: SavedWay
  profile: Profile
  /** the place that is read on the graph */
  at: number | null
  onAt: (at: number | null) => void
  onReplay: () => void
  onEdit: () => void
}

// What the way came to, how it went on, and at the end what changes it.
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
