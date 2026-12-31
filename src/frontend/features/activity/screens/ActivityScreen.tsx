'use client'
import Skeleton from 'react-loading-skeleton'
import type { ReactElement } from 'react'
import { UiWaiting } from '@/frontend/components/ui'
import { ActivityNowView } from '@/frontend/features/activity/components/now/ActivityNowView'
import { ActivitySavedLazy } from '@/frontend/features/activity/components/saved/ActivitySavedLazy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityScreen(_props: ActivityScreenProps): ReactElement {
  const { t } = useApp()
  const id = useAppQuery().get('id')
  const map = (
    <div className="relative h-dvh overflow-hidden">
      <h1 className="sr-only">{t('activity.what')}</h1>
      <Skeleton height="100%" borderRadius={0} containerClassName="absolute inset-0 leading-none" />
    </div>
  )
  if (!id)
    return (
      <UiWaiting key="now" fallback={map}>
        <ActivityNowView />
      </UiWaiting>
    )
  return (
    <UiWaiting key="saved" fallback={map}>
      <ActivitySavedLazy key={id} id={id} />
    </UiWaiting>
  )
}
