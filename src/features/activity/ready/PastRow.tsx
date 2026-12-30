import { useRouter } from 'next/navigation'
import type { ReactElement } from 'react'
import { ActivityRow } from '@/components/activity'
import type { ActivityLine } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'

// One way that was gone, and the day it was.
export function PastRow({ item }: { item: ActivityLine }): ReactElement {
  const { t, fmt } = useApp()
  const router = useRouter()
  return (
    <ActivityRow
      item={item}
      about={relDay(item.date, t, fmt.date)}
      onOpen={() => router.push(`/activity?id=${item.id}`)}
    />
  )
}
