import type { ReactElement } from 'react'
import { ActivityRow } from '@/frontend/components/activity/ActivityRow'
import type { ActivityLine } from '@/shared/schemas/activity/activities'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import type { UiBoxFrame } from '@/frontend/utils/ui/uiDressed'
import { useApp } from '@/frontend/hooks/app/useApp'
import { relDay } from '@/frontend/services/clock/clockDays'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityPastRowProps {
  as: UiBoxFrame
  item: ActivityLine
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityPastRow({ as, item }: ActivityPastRowProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <ActivityRow
      as={as}
      item={item}
      about={relDay(item.date, t, fmt.date)}
      onOpen={() => openPage(`/activity?id=${item.id}`)}
    />
  )
}
