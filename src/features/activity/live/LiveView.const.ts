import type { ComponentType } from 'react'
import type { ActivityWay } from '@/domain/activity'
import { GymLive } from './kinds/GymLive'
import type { LiveProps } from './liveProps'
import { MillLive } from './kinds/MillLive'
import { PoolLive } from './kinds/PoolLive'
import { RepsLive } from './kinds/RepsLive'
import { RoundsLive } from './kinds/RoundsLive'
import { RouteLive } from './kinds/RouteLive'

export const LIVE: Record<ActivityWay, ComponentType<LiveProps>> = {
  route: RouteLive,
  gym: GymLive,
  reps: RepsLive,
  rounds: RoundsLive,
  pool: PoolLive,
  mill: MillLive,
}
