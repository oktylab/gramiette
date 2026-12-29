'use client'
import type { ReactElement } from 'react'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { ActivityDetail } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { replaced, whole } from './correct'
import { CorrectGym } from './CorrectGym'
import { CorrectRow } from './CorrectRow'

interface CorrectSetsProps {
  detail: ActivityDetail
  onChange: (detail: ActivityDetail) => void
}

// A row for each thing that was counted.
export function CorrectSets({ detail, onChange }: CorrectSetsProps): ReactElement | null {
  const { t } = useApp()
  const { poolM, lengths, times } = ACTIVITY_LIMITS
  switch (detail.way) {
    case 'pool':
      return (
        <>
          <CorrectRow
            label={t('act.unit.lengths')}
            value={detail.lengths}
            max={lengths}
            onChange={(next) => onChange({ ...detail, lengths: whole(next) })}
          />
          <CorrectRow
            label={t('act.pool.long')}
            value={detail.poolM}
            max={poolM.most}
            unit="m"
            onChange={(next) => onChange({ ...detail, poolM: Math.max(poolM.least, next ?? 0) })}
          />
        </>
      )
    case 'reps':
      return (
        <>
          {detail.sets.map((count, i) => (
            <CorrectRow
              key={i}
              label={t('act.setN', { n: i + 1 })}
              value={count}
              max={times}
              onChange={(next) => onChange({ ...detail, sets: replaced(detail.sets, i, Math.max(1, whole(next))) })}
            />
          ))}
        </>
      )
    case 'gym':
      return <CorrectGym detail={detail} onChange={onChange} />
    case 'route':
    case 'rounds':
    case 'mill':
      return null
  }
}
