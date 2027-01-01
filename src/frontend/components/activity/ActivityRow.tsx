import type { ReactElement } from 'react'
import { UiIcon, UiSwipeRow } from '@/frontend/components/ui'
import type { ActivityLine } from '@/shared/schemas/activity/activities'
import { ACTIVITY_ROW_LOOKS, type ActivityRowLook } from '@/frontend/config/activity'
import type { UiBoxFrame } from '@/frontend/utils/ui/uiDressed'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ActivityRowContent } from './ActivityRowContent'
import { useActivityRemove } from '@/frontend/hooks/activity/useActivityRemove'
import { ActivityRowFrame } from './ActivityRowFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityRowProps {
  look?: ActivityRowLook
  as?: UiBoxFrame
  item: ActivityLine
  about: string
  onOpen: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityRow({ look = 'plain', as = <div />, item, about, onOpen }: ActivityRowProps): ReactElement {
  const { t } = useApp()
  const remove = useActivityRemove()
  return (
    <UiSwipeRow as={as} end={{ icon: 'trash', label: t('common.delete'), run: () => remove(item.id), isRemoval: true }}>
      <ActivityRowFrame look={look} onClick={onOpen}>
        <ActivityRowContent look={look} item={item} about={about} />
        <span className={ACTIVITY_ROW_LOOKS[look].opens}>
          <UiIcon name="chevronRight" />
        </span>
      </ActivityRowFrame>
    </UiSwipeRow>
  )
}
