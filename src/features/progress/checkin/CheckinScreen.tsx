'use client'
import type { ReactElement } from 'react'
import { ErrorBox, Header, Skeleton } from '@/components/ui'
import { useEnergy } from '@/features/progress/data/useEnergy'
import { verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'
import { CheckinView } from './CheckinView'

// The check-in: what to do and why, what it rests on, and the answer at the end.
export function CheckinScreen(): ReactElement {
  const { t } = useApp()
  const { data: energy, error, reload } = useEnergy()
  const title = energy?.ready ? verdictTitle(energy, t) : t('progress.checkin.open')
  return (
    <>
      <Header title={title} back={{ label: t('tab.progress'), to: '/progress' }} />
      {error && !energy && <ErrorBox error={error} onRetry={() => void reload()} t={t} />}
      {!energy && !error && <Skeleton height={320} />}
      {energy?.ready && <CheckinView energy={energy} />}
    </>
  )
}
