'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { ErrorBox, Skeleton } from '@/components/ui'
import type { EnergyState } from '@/contracts/energy'
import { nextCheckIn } from '@/features/progress/checkInDays'
import { dayAhead } from '@/features/progress/dateWords'
import { useEnergy } from '@/features/progress/useEnergy'
import { verdictTitle } from '@/features/progress/verdict'
import type { T } from '@/i18n'
import type { User } from '@/contracts/profile'
import { useApp } from '@/page/app/useApp'
import type { Fmt } from '@/page/format/format'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function CheckinCard(): ReactElement {
  const { t, fmt, user } = useApp()
  const { data: energy, error, reload } = useEnergy()
  if (!energy) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={96} />
  const date = dateLine(energy, t, fmt, user)
  const answer = (
    <>
      <h2 className="verdict">{energy.ready ? verdictTitle(energy, t) : t('progress.facts')}</h2>
      {date && <p className="muted mt-1">{date}</p>}
    </>
  )
  // The button is filled only when a decision is waiting.
  if (energy.ready && energy.due)
    return (
      <section className="card">
        {answer}
        <Link href="/settings/plan" className="btn primary mt-4">
          {t('progress.checkin.open')}
        </Link>
      </section>
    )
  return (
    <Link href="/settings/plan" className="card tap">
      {answer}
    </Link>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dateLine(energy: EnergyState, t: T, fmt: Fmt, user: User): string | null {
  if (!energy.ready) return null
  if (energy.break) return t('progress.pause.until', { date: dayAhead(energy.break.until, energy.today, fmt) })
  const next = nextCheckIn(energy, user)
  if (energy.due || !next || next <= energy.today) return null
  return t('progress.next', { date: dayAhead(next, energy.today, fmt) })
}
