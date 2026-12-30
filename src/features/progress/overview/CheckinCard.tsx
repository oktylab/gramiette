'use client'
import type { ReactElement } from 'react'
import { Icon, PageLink } from '@/components/ui'
import { verdictReason, verdictTitle } from '@/features/progress/checkin/verdict'
import { useEnergy } from '@/components/energy/useEnergy'
import { useApp } from '@/page/app/useApp'
import { checkinLine } from './checkinLine'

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
  const isYoung = energy.advice.verdict === 'learning' && !energy.due && !energy.lowDays.length
  const words = (
    <>
      <h2>{verdictTitle(energy, t)}</h2>
      <p>{verdictReason(energy, t, fmt, user)}</p>
      {line && <p className="ans-line num">{line}</p>}
    </>
  )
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
