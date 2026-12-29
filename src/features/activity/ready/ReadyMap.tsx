'use client'
import { type ReactElement, useEffect, useSyncExternalStore } from 'react'
import type { ActivityKind } from '@/domain/activity'
import { RoutePicture } from '@/features/activity/map/RoutePicture'
import type { Room } from '@/features/activity/panel/Layout'
import { usePlaceAllowed } from '@/page/recording/usePlaceAllowed'
import { whereabouts } from '@/page/recording/Whereabouts'
import { FirstStage } from './FirstStage'
import { isPlaceOff } from '@/features/activity/map/here/isPlaceOff'

// The streets around somebody who may be placed.
export function ReadyMap({ room, kind }: { room: Room; kind: ActivityKind }): ReactElement {
  const { allowed } = usePlaceAllowed()
  const isOff = useSyncExternalStore(whereabouts.subscribe, isPlaceOff, () => false)
  useEffect(() => {
    if (allowed === 'yes') whereabouts.look()
  }, [allowed])
  const onAllow = isOff ? () => void whereabouts.wake() : undefined
  const empty = <FirstStage room={room} kind={kind} onAllow={onAllow} />
  return <RoutePicture room={room} track={null} isLive empty={empty} />
}
