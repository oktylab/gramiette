'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ActivityRow, durationText } from '@/components/activity'
import { IconButton } from '@/components/ui'
import { activities } from '@/contracts/activities'
import { useAnswer } from '@/page/api/useAnswer'
import type { Open } from '@/features/today/opened'
import { useApp } from '@/page/app/useApp'

interface DayActivitiesProps {
  date: string
  onOpen: Open
}

// What was done that day. The card is there on every day, so that nothing under it moves. No calories: the food of the day
// stays the same.
export function DayActivities({ date, onOpen }: DayActivitiesProps): ReactElement {
  const { t, fmt } = useApp()
  const router = useRouter()
  const done = useAnswer(activities.list, { query: { from: date, to: date } }).data?.items ?? []
  const seconds = done.reduce((sum, item) => sum + item.seconds, 0)
  return (
    <section className="card today-acts act-rows" aria-label={t('today.edit.activities')}>
      <div className="meal-h">
        <div className="meal-m">
          <span className="meal-n">{t('tab.activity')}</span>
          <span className="meal-v num">{seconds ? durationText(seconds, t) : t('act.minutes', { n: 0 })}</span>
        </div>
        <IconButton icon="plus" label={t('today.activity.add')} onClick={() => onOpen({ is: 'addActivity' })} />
      </div>
      {done.toReversed().map((item) => (
        <ActivityRow
          key={item.id}
          item={item}
          about={`${fmt.time(item.startedAt)}, ${durationText(item.seconds, t)}`}
          onOpen={() => router.push(`/activity?id=${item.id}`)}
        />
      ))}
    </section>
  )
}
