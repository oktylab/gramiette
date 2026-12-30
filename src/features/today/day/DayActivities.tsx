'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ActivityRow, durationText } from '@/components/activity'
import { IconButton } from '@/components/ui'
import { activities } from '@/contracts/activities'
import { doneOn } from '@/features/today/data/doneOn'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { FactPic } from './FactPic'

// The ways that were gone that day, each like the drinks and the weight above. A day without one only has the way to go one,
// and only today. No calories: the food of the day stays the same.
export function DayActivities({ date }: { date: string }): ReactElement | null {
  const { t, fmt } = useApp()
  const router = useRouter()
  const done = useAnswer(activities.list, doneOn(date)).data?.items ?? []
  if (done.length)
    return (
      <div className="today-acts act-rows">
        {done.toReversed().map((item) => (
          <ActivityRow
            key={item.id}
            item={item}
            about={`${fmt.time(item.startedAt)}, ${durationText(item.seconds, t)}`}
            onOpen={() => router.push(`/activity?id=${item.id}`)}
          />
        ))}
      </div>
    )
  if (date !== localISO()) return null
  return (
    <div className="fact-h">
      <FactPic name="shoe" />
      <div className="meal-m">
        <span className="meal-n">{t('tab.activity')}</span>
      </div>
      <IconButton icon="plus" label={t('act.start')} onClick={() => router.push('/activity')} />
    </div>
  )
}
