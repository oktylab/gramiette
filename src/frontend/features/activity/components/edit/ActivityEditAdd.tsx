import { ACTIVITY_ADD_LOOKS, type ActivitySide } from '@/frontend/features/activity/config/activityEdit'
import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditAddProps {
  side: ActivitySide
  onAdd: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditAdd({ side, onAdd }: ActivityEditAddProps): ReactElement {
  const { t } = useApp()
  const label = t(side === 'from' ? 'activity.edit.before' : 'activity.edit.after')
  return (
    <button
      type="button"
      className={uiLooks(
        'absolute inset-y-0 grid w-44 place-items-center text-[min(1.25rem,22px)] text-label',
        ACTIVITY_ADD_LOOKS[side],
      )}
      aria-label={label}
      onClick={onAdd}
    >
      <UiIcon name="plus" />
    </button>
  )
}
