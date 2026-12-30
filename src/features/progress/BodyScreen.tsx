'use client'
import type { ReactElement } from 'react'
import { Header, Waits } from '@/components/ui'
import { BodyKinds } from '@/features/progress/body/BodyKinds'
import { useApp } from '@/page/app/useApp'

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
