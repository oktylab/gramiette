'use client'
import type { ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { WAY_OF } from '@/domain/activity'
import { lastOf } from '@/features/activity/lastOf'
import { useGoing } from './useGoing'
import { useScreenOn } from './useScreenOn'
import { LIVE } from './LiveView.const'

export function LiveView({ item, list }: { item: ActivityLine; list: ActivityLine[] }): ReactElement {
  const going = useGoing(item)
  useScreenOn(!going.isPaused)
  const Live = LIVE[WAY_OF[item.kind]]
  return <Live going={going} last={lastOf(list, item.kind)} />
}
