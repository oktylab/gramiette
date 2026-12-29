'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ActivityRow, durationText } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'

// The activities of one day, under its food.
export function DayDone({ items }: { items: ActivityLine[] }): ReactElement | null {
  const { t } = useApp()
  const router = useRouter()
  if (!items.length) return null
  return (
    <div className="-mx-[18px] mt-3">
      {items.map((item) => (
        <ActivityRow
          key={item.id}
          item={item}
          about={durationText(item.seconds, t)}
          onOpen={() => router.push(`/activity?id=${item.id}`)}
        />
      ))}
    </div>
  )
}
