import type { ReactElement } from 'react'
import { activities } from '@/contracts/activities'
import { useLater } from '@/page/api/useLater'
import { GoingLink } from './GoingLink'

export function RunningPill(): ReactElement | null {
  const data = useLater(activities.going, {})
  return data?.item ? <GoingLink item={data.item} /> : null
}
