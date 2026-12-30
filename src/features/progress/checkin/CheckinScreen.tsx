'use client'
import type { ReactElement } from 'react'
import { Header, Later, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { Checkin } from './Checkin'
import { CheckinTitle } from './CheckinTitle'

// The check-in: what to do and why, what it rests on, and the answer at the end.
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
