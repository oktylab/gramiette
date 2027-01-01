import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { ActivityCardHead } from '@/frontend/features/activity/components/card/ActivityCardHead'
import { ACTIVITY_FOLD_LOOK } from '@/frontend/features/activity/config/activityPanel'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityWeekHeadProps {
  about: string
  isOpen: boolean
  onOpen: ((isOpen: boolean) => void) | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityWeekHead({ about, isOpen, onOpen }: ActivityWeekHeadProps): ReactElement {
  const { t } = useApp()
  if (!onOpen) return <ActivityCardHead title={t('activity.thisWeek')} about={about} />
  return (
    <ActivityCardHead
      title={
        <button type="button" className={ACTIVITY_FOLD_LOOK} aria-expanded={isOpen} onClick={() => onOpen(!isOpen)}>
          {t('activity.thisWeek')}
          <span className="flex-none text-16 text-label-2 transition-[rotate] duration-med group-aria-expanded:rotate-180">
            <UiIcon name="chevronDown" />
          </span>
        </button>
      }
      about={about}
    />
  )
}
