'use client'
import type { ReactElement } from 'react'
import { Header, Later, Waits } from '@/components/ui'
import { Checkin } from '@/features/progress/checkin/Checkin'
import { CheckinTitle } from '@/features/progress/checkin/CheckinTitle'
import { useApp } from '@/page/app/useApp'

export function CheckinScreen(): ReactElement {
  const { t } = useApp()
  const title = (
    <Later instead={t('progress.checkin.open')}>
      <CheckinTitle />
    </Later>
  )
  return (
    <>
      <Header title={title} back={{ label: t('tab.progress'), to: '/progress' }} />
      <Waits name="checkin">
        <Checkin />
      </Waits>
    </>
  )
}
