'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { ErrorBox, Skeleton } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import type { EnergyState } from '@/contracts/energy'
import { nextCheckIn } from '@/features/progress/checkInDays'
import { dayAhead } from '@/features/progress/dateWords'
import { useEnergy } from '@/features/progress/useEnergy'
import { verdictTitle } from '@/features/progress/verdict'
import type { T } from '@/i18n'
import type { User } from '@/contracts/profile'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import type { Fmt } from '@/page/format/format'
import { burnBasis } from '@/rules/energy/burnBasis'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function CheckinCard(): ReactElement {
  const { t, fmt, user } = useApp()
  const { data: energy, error, reload } = useEnergy()
  if (!energy) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={96} />
  const line = lineUnder(energy, t, fmt, user)
  const answer = (
    <>
      <h2 className="verdict">{energy.ready ? verdictTitle(energy, t) : t('progress.facts')}</h2>
      {line && <p className="muted mt-1">{line}</p>}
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
    <Link href={energy.ready ? '/settings/plan' : '/welcome?from=settings'} className="card tap">
      {answer}
    </Link>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The facts to add, how far the first estimate is, or the day of the next check-in.
function lineUnder(energy: EnergyState, t: T, fmt: Fmt, user: User): string | null {
  if (!energy.ready) return cap(energy.missing.map((fact) => t(`progress.fact.${fact}`)).join(', '))
  if (energy.break) return t('progress.pause.until', { date: dayAhead(energy.break.until, energy.today, fmt) })
  const { needDays, needWeighIns } = energyConfig(user.settings.energyModel)
  const { isLearnt, loggedDays, weighIns } = burnBasis(energy, { needDays, needWeighIns })
  if (energy.advice.verdict === 'learning' && !isLearnt) {
    const days = t('burn.missing.days', { n: loggedDays, of: needDays })
    return `${days}, ${t('burn.missing.weighIns', { n: weighIns, of: needWeighIns })}`
  }
  const next = nextCheckIn(energy, user)
  if (energy.due || !next || next <= energy.today) return null
  return t('progress.next', { date: dayAhead(next, energy.today, fmt) })
}
