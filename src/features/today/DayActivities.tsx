'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ActivityRow, durationText } from '@/components/activity'
import { activities } from '@/contracts/activities'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'

// What was done that day, one quiet row each, and nothing on a day without. No calories: the food of the day stays the same.
export function DayActivities({ date }: { date: string }): ReactElement | null {
  const { t, fmt } = useApp()
  const router = useRouter()
  const done = useAnswer(activities.list, { query: { from: date, to: date } }).data?.items
  if (!done?.length) return null
  return (
    <section className="card today-acts act-rows" aria-label={t('today.edit.activities')}>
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
