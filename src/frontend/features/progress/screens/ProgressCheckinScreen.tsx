'use client'
import type { ReactElement } from 'react'
import { UiHeader, UiLater, UiWaiting } from '@/frontend/components/ui'
import { ProgressCheckin } from '@/frontend/features/progress/components/checkin/ProgressCheckin'
import { ProgressCheckinTitle } from '@/frontend/features/progress/components/checkin/ProgressCheckinTitle'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressCheckinScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressCheckinScreen(_props: ProgressCheckinScreenProps): ReactElement {
  const { t } = useApp()
  const title = (
    <UiLater fallback={t('progress.checkin.open')}>
      <ProgressCheckinTitle />
    </UiLater>
  )
  return (
    <>
      <UiHeader title={title} back={{ label: t('tab.progress'), to: '/progress' }} />
      <UiWaiting>
        <ProgressCheckin />
      </UiWaiting>
    </>
  )
}
