'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { ErrorBox, Icon, Skeleton } from '@/components/ui'
import { useEnergy } from '@/features/progress/data/useEnergy'
import { verdictReason, verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'
import { checkinLine } from './checkinLine'

// How it goes, in words, on the coloured ground: the charts under it only show why.
export function CheckinCard(): ReactElement | null {
  const { t, fmt, user } = useApp()
  const { data: energy, error, reload } = useEnergy()
  if (!energy) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={176} />
  if (!energy.ready)
    return (
      <section className="field-in ans">
        <h2>{t('progress.start')}</h2>
        <Link href="/welcome?from=settings" className="btn primary">
          {t('progress.facts')}
        </Link>
      </section>
    )
  const line = checkinLine(energy, t, fmt, user)
  const isYoung = energy.advice.verdict === 'learning' && !energy.due && !energy.break && !energy.lowDays.length
  const words = (
    <>
      <h2>{verdictTitle(energy, t)}</h2>
      <p>{verdictReason(energy, t, fmt, user)}</p>
      {line && <p className="ans-line num">{line}</p>}
    </>
  )
  // A button of its own only when a decision is waiting.
  if (energy.due || isYoung)
    return (
      <section className="field-in ans">
        {words}
        {energy.due && (
          <Link href="/progress/checkin" className="btn primary">
            {t('progress.checkin.open')}
          </Link>
        )}
      </section>
    )
  return (
    <Link href="/progress/checkin" className="field-in ans more">
      {words}
      <Icon name="chevronRight" />
    </Link>
  )
}
