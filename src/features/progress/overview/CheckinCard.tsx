'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { ErrorBox, Row } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import { useEnergy } from '@/features/progress/data/useEnergy'
import { verdictTitle } from '@/features/progress/verdict'
import { useApp } from '@/page/app/useApp'
import { burnBasis } from '@/rules/energy/burnBasis'
import { nextWords } from './nextWords'

// Not there while the diary is too young for an answer.
export function CheckinCard(): ReactElement | null {
  const { t, fmt, user } = useApp()
  const { data: energy, error, reload } = useEnergy()
  if (!energy) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : null
  if (!energy.ready)
    return (
      <div className="sect-b">
        <Row href="/welcome?from=settings" title={t('progress.facts')} chevron />
      </div>
    )
  // The button is filled only when a decision is waiting.
  if (energy.due)
    return (
      <section className="card">
        <h2 className="verdict">{verdictTitle(energy, t)}</h2>
        <Link href="/settings/plan" className="btn primary mt-4">
          {t('progress.checkin.open')}
        </Link>
      </section>
    )
  const { isLearnt } = burnBasis(energy, energyConfig(user.settings.energyModel))
  if (energy.advice.verdict === 'learning' && !isLearnt && !energy.break) return null
  return (
    <div className="sect-b">
      <Row href="/settings/plan" title={verdictTitle(energy, t)} subtitle={nextWords(energy, t, fmt, user)} chevron />
    </div>
  )
}
