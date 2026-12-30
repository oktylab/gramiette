import type { ReactElement } from 'react'
import { titleOf } from '@/components/activity'
import type { Activity } from '@/contracts/activities'
import { CardHead } from '@/features/activity/card/CardHead'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'

// What it was and when.
export function SavedHead({ item }: { item: Activity }): ReactElement {
  const { t, fmt } = useApp()
  const { date, startedAt } = item
  return <CardHead title={<h1>{titleOf(item, t)}</h1>} about={`${relDay(date, t, fmt.date)}, ${fmt.time(startedAt)}`} />
}
