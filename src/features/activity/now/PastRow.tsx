import type { ReactElement } from 'react'
import { ActivityRow } from '@/components/activity/ActivityRow'
import type { ActivityLine } from '@/contracts/activities'
import { openPage } from '@/page/address/openPage'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'

export function PastRow({ item }: { item: ActivityLine }): ReactElement {
  const { t, fmt } = useApp()
  return (
    <ActivityRow
      item={item}
      about={relDay(item.date, t, fmt.date)}
      onOpen={() => openPage(`/activity?id=${item.id}`)}
    />
  )
}
