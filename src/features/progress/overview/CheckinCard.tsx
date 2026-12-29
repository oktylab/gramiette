'use client'
import { type ReactElement, useState } from 'react'
import { ErrorBox, Row } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import { CheckinSheet } from '@/features/progress/checkin/CheckinSheet'
import { useEnergy } from '@/features/progress/data/useEnergy'
import { verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'
import { burnBasis } from '@/rules/energy/burnBasis'
import { checkinLine } from './checkinLine'

// Not there while the diary is too young for an answer and nothing is asked.
export function CheckinCard(): ReactElement | null {
  const { t, fmt, user } = useApp()
  const [isOpen, setOpen] = useState(false)
  const { data: energy, error, reload } = useEnergy()
  if (!energy) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : null
  if (!energy.ready)
    return (
      <div className="sect-b">
        <Row href="/welcome?from=settings" title={t('progress.facts')} chevron />
      </div>
    )
  const open = (): void => setOpen(true)
  const sheet = isOpen && <CheckinSheet energy={energy} onClose={() => setOpen(false)} />
  // The button is filled only when a decision is waiting.
  if (energy.due)
    return (
      <section className="card">
        <h2 className="verdict">{verdictTitle(energy, t)}</h2>
        <button type="button" className="btn primary mt-4" onClick={open}>
          {t('progress.checkin.open')}
        </button>
        {sheet}
      </section>
    )
  const { isLearnt } = burnBasis(energy, energyConfig(user.settings.energyModel))
  const isYoung = energy.advice.verdict === 'learning' && !isLearnt && !energy.break
  if (isYoung && !energy.lowDays.length) return null
  return (
    <div className="sect-b">
      <Row title={verdictTitle(energy, t)} subtitle={checkinLine(energy, t, fmt, user)} chevron onClick={open} />
      {sheet}
    </div>
  )
}
