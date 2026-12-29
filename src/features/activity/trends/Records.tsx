'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { SmallPicture, useWay } from '@/components/activity'
import { RowText } from '@/components/ui'
import type { ActivityLine } from '@/contracts/activities'
import { useExerciseName } from '@/features/activity/gym/exerciseName'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { recordsOf } from './recordsOf'

// The best of one kind. Each opens the activity it was done in.
export function Records({ list }: { list: ActivityLine[] }): ReactElement {
  const { t, fmt } = useApp()
  const way = useWay()
  const nameOf = useExerciseName()
  const router = useRouter()
  return (
    <div className="act-rows">
      {recordsOf(list, { t, fmt, way, nameOf }).map(({ key, name, value, item }) => (
        <button key={key} type="button" className="act-row" onClick={() => router.push(`/activity?id=${item.id}`)}>
          <SmallPicture item={item} />
          <RowText title={name} subtitle={relDay(item.date, t, fmt.date)} />
          <b className="num">{value}</b>
        </button>
      ))}
    </div>
  )
}
