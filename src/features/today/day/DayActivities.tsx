'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ActivityRow, durationText } from '@/components/activity'
import { Icon } from '@/components/ui'
import { activities } from '@/contracts/activities'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'

interface DayActivitiesProps {
  date: string
  today: string
}

// What was done that day. The card is there on every day, so that nothing under it moves, and today its plus leads to the start of one. No
// calories: the food of the day stays the same.
export function DayActivities({ date, today }: DayActivitiesProps): ReactElement {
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
        {date === today && (
          <Link href="/activity" replace className="iconbtn bare sm" aria-label={t('today.activity.start')}>
            <Icon name="plus" />
          </Link>
        )}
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
