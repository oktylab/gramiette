import type { ReactElement } from 'react'
import { ActivityRows } from '@/frontend/components/activity/ActivityRows'
import type { ActivityLine } from '@/shared/schemas/activity/activities'
import { ActivityPastRow } from './ActivityPastRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityPastListProps {
  list: ActivityLine[]
  isOpen: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityPastList({ list, isOpen }: ActivityPastListProps): ReactElement {
  const [last, ...before] = list.slice(0, 100)
  return (
    <ActivityRows as={<div className="mt-12" />}>
      {last && (
        <div data-seen>
          <ActivityPastRow item={last} />
        </div>
      )}
      <div inert={!isOpen}>
        {before.map((item) => (
          <ActivityPastRow key={item.id} item={item} />
        ))}
      </div>
    </ActivityRows>
  )
}
