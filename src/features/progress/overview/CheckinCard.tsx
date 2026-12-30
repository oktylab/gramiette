'use client'
import type { ReactElement } from 'react'
import { Icon, PageLink } from '@/components/ui'
import { useEnergy } from '@/features/progress/data/useEnergy'
import { verdictReason, verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'
import { checkinLine } from './checkinLine'

// How it goes, in words, on the coloured ground: the charts under it only show why.
export function CheckinCard(): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useEnergy()
  if (!energy.ready)
    return (
      <section className="field-in ans">
        <h2>{t('progress.start')}</h2>
        <PageLink href="/welcome?from=settings" className="btn primary">
          {t('progress.facts')}
        </PageLink>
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
          <PageLink href="/progress/checkin" className="btn primary">
            {t('progress.checkin.open')}
          </PageLink>
        )}
      </section>
    )
  return (
    <PageLink href="/progress/checkin" className="field-in ans more">
      {words}
      <Icon name="chevronRight" />
    </PageLink>
  )
}
