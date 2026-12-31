import type { ReactElement } from 'react'
import { ACTIVITY_MOTIONS } from '@/frontend/config/activity'
import { ActivityMotionMark } from '@/frontend/components/activity/ActivityMotionMark'
import { useActivityMotion } from '@/frontend/hooks/activity/useActivityMotion'
import { UiIcon, UiPageLink } from '@/frontend/components/ui'
import type { GoingActivity } from '@/shared/schemas/activity/activities'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellGoingLinkProps {
  item: GoingActivity
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellGoingLink({ item }: ShellGoingLinkProps): ReactElement {
  const { t } = useApp()
  const { motion } = useActivityMotion(item)
  return (
    <UiPageLink
      href="/activity"
      isReplacing
      className={uiLooks(
        'fixed inset-s-[calc(20px+var(--spacing-safe-l))] inset-e-[calc(20px+var(--spacing-safe-r))] bottom-[calc(22px+var(--spacing-safe-b)+var(--bar-h))] z-50 mx-auto h-(--going-h) max-w-328 away:hidden wide:inset-s-[calc(14px+var(--spacing-safe-l)+var(--spacing-rail))] wide:bottom-[calc(12px+var(--spacing-safe-b))]',
        'flex animate-toast items-center gap-10 rounded-pill bg-accent ps-18 pe-20 font-600 text-on-accent shadow-float [--icon:1.375rem] [--sees:28px] *:first:bg-transparent *:first:text-on-accent',
      )}
      data-running=""
    >
      <ActivityMotionMark motion={motion} />
      <span className="-me-cut flex-1 truncate pe-cut">{t(ACTIVITY_MOTIONS[motion].name)}</span>
      <UiIcon name="chevronRight" />
    </UiPageLink>
  )
}
