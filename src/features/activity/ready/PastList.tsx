'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ActivityRow } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'
import { MOST } from './PastList.const'

// Every way that was gone, the newest first. It is always there under the week, so that it comes up with the panel under a
// finger.
export function PastList({ list, isOpen }: { list: ActivityLine[]; isOpen: boolean }): ReactElement {
  const { t, fmt } = useApp()
  const router = useRouter()
  return (
    <div className="act-rows act-past" inert={!isOpen}>
      {list.slice(0, MOST).map((item) => (
        <ActivityRow
          key={item.id}
          item={item}
          about={relDay(item.date, t, fmt.date)}
          onOpen={() => router.push(`/activity?id=${item.id}`)}
        />
      ))}
    </div>
  )
}
