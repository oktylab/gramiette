import type { ReactElement } from 'react'
import { activities } from '@/contracts/activities'
import { useAnswer } from '@/page/api/useAnswer'
import { GoingLink } from './GoingLink'

// The activity that goes on, above the bar of every other page.
export function RunningPill(): ReactElement | null {
  const { data } = useAnswer(activities.going, {})
  return data?.item ? <GoingLink item={data.item} /> : null
}
