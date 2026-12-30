'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { BodyKinds } from './BodyKinds'

export function BodyScreen(): ReactElement {
  const { t } = useApp()
  return (
    <>
      <Header title={t('progress.link.body')} back={{ label: t('tab.progress'), to: '/progress' }} />
      <Waits name="body">
        <BodyKinds />
      </Waits>
    </>
  )
}
