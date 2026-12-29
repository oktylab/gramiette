import type { ReactElement } from 'react'
import { durationText } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { weekSeconds } from './weeks'

interface WeekLineProps {
  list: ActivityLine[]
  onOpen: () => void
}

// The time of this week beside the ones before it. It opens what was done.
export function WeekLine({ list, onOpen }: WeekLineProps): ReactElement {
  const { t, fmt } = useApp()
  const weeks = weekSeconds(list, fmt.weekOf(localISO()))
  const most = Math.max(1, ...weeks)
  return (
    <button type="button" className="act-week num" data-seen onClick={onOpen}>
      <span>
        {t('act.thisWeek')} <b>{durationText(weeks.at(-1) ?? 0, t)}</b>
      </span>
      <span className="act-tiny" aria-hidden="true">
        {weeks.map((seconds, i) => (
          <i key={i} style={{ height: `${Math.max(10, (seconds / most) * 100)}%` }} />
        ))}
      </span>
    </button>
  )
}
