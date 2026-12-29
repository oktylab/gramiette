'use client'
import type { ReactElement } from 'react'
import { ACTIVITY_LIMITS, FIRST_VALUES } from '@/config/activity'
import type { ActivityDetail } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { AddSetRow } from './AddSetRow'
import { GymSetRows } from './GymSetRows'
import { replaced, whole } from './lists'
import { NumberRow } from './NumberRow'

interface SetRowsProps {
  detail: ActivityDetail
  /** a new set is filled in with it */
  last: ActivityDetail | null
  onChange: (detail: ActivityDetail) => void
}

// A row for each thing that was counted.
export function SetRows({ detail, last, onChange }: SetRowsProps): ReactElement | null {
  const { t } = useApp()
  const { poolM, lengths, sets, times } = ACTIVITY_LIMITS
  const lastCount = (last?.way === 'reps' && last.sets[0]) || FIRST_VALUES.reps
  switch (detail.way) {
    case 'pool':
      return (
        <>
          <NumberRow
            label={t('act.unit.lengths')}
            value={detail.lengths}
            max={lengths}
            onChange={(next) => onChange({ ...detail, lengths: whole(next) })}
          />
          <NumberRow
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
            <NumberRow
              key={i}
              label={t('act.setN', { n: i + 1 })}
              value={count}
              max={times}
              onChange={(next) => onChange({ ...detail, sets: replaced(detail.sets, i, Math.max(1, whole(next))) })}
            />
          ))}
          {detail.sets.length < sets && (
            <AddSetRow
              label={t('act.set.add')}
              onAdd={() => onChange({ ...detail, sets: [...detail.sets, detail.sets.at(-1) ?? lastCount] })}
            />
          )}
        </>
      )
    case 'gym':
      return <GymSetRows detail={detail} last={last} onChange={onChange} />
    case 'route':
    case 'rounds':
    case 'mill':
      return null
  }
}
