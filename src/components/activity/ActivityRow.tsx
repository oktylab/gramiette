import type { ReactElement } from 'react'
import { Icon, SwipeRow } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { ActivityFace } from './ActivityFace'
import { useRemoveActivity } from './useRemoveActivity'

interface ActivityRowProps {
  item: ActivityLine
  about: string
  onOpen: () => void
}

// One activity in a list. It opens, and is pushed aside to delete it.
export function ActivityRow({ item, about, onOpen }: ActivityRowProps): ReactElement {
  const { t } = useApp()
  const remove = useRemoveActivity()
  return (
    <SwipeRow onDelete={() => void remove(item)} deleteLabel={t('common.delete')}>
      <button type="button" className="act-row" onClick={onOpen}>
        <ActivityFace item={item} about={about} />
        <Icon name="chevronRight" />
      </button>
    </SwipeRow>
  )
}
