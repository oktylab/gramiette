import type { ReactElement } from 'react'
import { UiAppLogo, UiIcon, UiRowText } from '@/frontend/components/ui'
import { ACTIVITY_ROW_LOOKS, type ActivityRowLook } from '@/frontend/config/activity'
import { useActivityWayText } from '@/frontend/hooks/activity/useActivityWayText'
import { useApp } from '@/frontend/hooks/app/useApp'
import { resultText, titleOf } from '@/frontend/utils/activity/activityText'
import type { ActivityLine } from '@/shared/schemas/activity/activities'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityRowContentProps {
  look?: ActivityRowLook
  item: Pick<ActivityLine, 'kind' | 'startedAt' | 'seconds' | 'distanceM' | 'outline' | 'fromApp'>
  about: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityRowContent({ look = 'plain', item, about }: ActivityRowContentProps): ReactElement {
  const { t } = useApp()
  const way = useActivityWayText()
  const { kind, outline, fromApp } = item
  return (
    <>
      <span className="relative grid size-44 flex-none place-items-center rounded-tile bg-card-2 text-22">
        {outline.length > 0 ? (
          <svg
            className="size-32 fill-none stroke-current stroke-[2.2] [stroke-linecap:round] [stroke-linejoin:round]"
            viewBox="0 0 32 32"
            aria-hidden="true"
          >
            <path d={`M${outline.map(([x, y]) => `${4 + x * 24} ${4 + y * 24}`).join('L')}`} />
          </svg>
        ) : (
          <UiIcon name={kind} />
        )}
        {fromApp && (
          <span className="absolute -inset-e-5 -bottom-5 rounded-circle shadow-[0_0_0_2px_var(--ground,var(--color-page))] [--logo:18px]">
            <UiAppLogo app={fromApp} isAlone />
          </span>
        )}
      </span>
      <UiRowText title={titleOf(item, t)} subtitle={about} />
      <b className={ACTIVITY_ROW_LOOKS[look].result}>{resultText(item, way)}</b>
    </>
  )
}
