'use client'
import { type ReactElement, useState } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import type { ActivityKind } from '@/domain/activity'
import { Records } from '@/features/activity/trends/Records'
import { Trends } from '@/features/activity/trends/Trends'
import { useApp } from '@/page/app/useApp'
import { PastList } from './PastList'

const VIEWS = ['all', 'trends', 'records'] as const

interface PastProps {
  list: ActivityLine[]
  /** the one that is chosen beside the button: trends and records are told of one kind */
  kind: ActivityKind
  isOpen: boolean
}

// What was done: every one of them, how it went over the months, and the best. It is always there under the week, so that
// it comes up with the panel under a finger.
export function Past({ list, kind, isOpen }: PastProps): ReactElement {
  const { t } = useApp()
  const [view, setView] = useState<(typeof VIEWS)[number]>('all')
  const ofKind = list.filter((item) => item.kind === kind)
  const hasNone = view !== 'all' && !ofKind.length
  return (
    <div className="act-past" inert={!isOpen}>
      <div className="act-words" role="group" aria-label={t('act.past')}>
        {VIEWS.map((one) => (
          <button key={one} type="button" aria-pressed={one === view} onClick={() => setView(one)}>
            {t(`act.past.${one}`)}
          </button>
        ))}
      </div>
      {view === 'all' && <PastList list={list} />}
      {hasNone && <p className="act-quiet">{t('act.past.none', { kind: t(`act.kind.${kind}`) })}</p>}
      {view === 'trends' && !hasNone && <Trends key={kind} list={ofKind} />}
      {view === 'records' && !hasNone && <Records list={ofKind} />}
    </div>
  )
}
