'use client'
import type { ReactElement } from 'react'
import { ActivityRow } from '@/components/activity/ActivityRow'
import { durationText } from '@/components/activity/activityText'
import { IconButton } from '@/components/ui'
import { activities } from '@/contracts/activities'
import { doneOn } from '@/features/today/day/shownDay'
import { openPage } from '@/page/address/openPage'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { FactPic } from './FactPic'

export function DayActivities({ date }: { date: string }): ReactElement | null {
  const { t, fmt } = useApp()
  const done = useData(activities.list, doneOn(date)).items
  if (done.length)
    return (
      <div className="today-acts act-rows">
        {done.toReversed().map((item) => (
          <ActivityRow
            key={item.id}
            item={item}
            about={`${fmt.time(item.startedAt)}, ${durationText(item.seconds, t)}`}
            onOpen={() => openPage(`/activity?id=${item.id}`)}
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
      <IconButton icon="plus" label={t('act.start')} onClick={() => openPage('/activity')} />
    </div>
  )
}
