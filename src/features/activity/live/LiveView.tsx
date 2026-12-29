'use client'
import type { ComponentType, ReactElement } from 'react'
import type { ActivityLine } from '@/contracts/activities'
import { type ActivityWay, WAY_OF } from '@/domain/activity'
import { lastOf } from '@/features/activity/useActivities'
import { GymLive } from './GymLive'
import type { LiveProps } from './liveProps'
import { MillLive } from './MillLive'
import { PoolLive } from './PoolLive'
import { RepsLive } from './RepsLive'
import { RoundsLive } from './RoundsLive'
import { RouteLive } from './RouteLive'
import { useGoing } from './useGoing'
import { useScreenOn } from './useScreenOn'

const LIVE: Record<ActivityWay, ComponentType<LiveProps>> = {
  route: RouteLive,
  gym: GymLive,
  reps: RepsLive,
  rounds: RoundsLive,
  pool: PoolLive,
  mill: MillLive,
}

export function LiveView({ item, list }: { item: ActivityLine; list: ActivityLine[] }): ReactElement {
  const going = useGoing(item)
  useScreenOn(!going.isPaused)
  const Live = LIVE[WAY_OF[item.kind]]
  return <Live going={going} last={lastOf(list, item.kind)} />
}
